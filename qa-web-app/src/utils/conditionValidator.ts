import {
    AttributeType,
    ConditionOperator,
    IAttributeMetadata,
    IQueryCondition,
    IQueryGroup
} from "../types";

/**
 * Validation result for a condition
 */
export interface IConditionValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    suggestions: string[];
}

/**
 * Validates a single query condition
 */
export function validateCondition(
    condition: IQueryCondition,
    attribute?: IAttributeMetadata
): IConditionValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Check if condition is enabled
    if (condition.enabled === false) {
        return { isValid: true, errors, warnings: ["Condition is disabled"], suggestions };
    }

    // Basic required fields
    if (!condition.attributeName) {
        errors.push("Attribute name is required");
    }

    if (!condition.operator) {
        errors.push("Operator is required");
    }

    // Validate value based on operator
    const nullOperators = new Set([ConditionOperator.Null, ConditionOperator.NotNull]);
    const multiValueOperators = new Set([ConditionOperator.In, ConditionOperator.NotIn]);

    if (!nullOperators.has(condition.operator)) {
        if (multiValueOperators.has(condition.operator)) {
            if (!condition.values || condition.values.length === 0) {
                errors.push("At least one value is required for this operator");
            } else if (condition.values.length > 1000) {
                errors.push("Maximum 1000 values allowed");
            }
        } else {
            if (condition.value === undefined || condition.value === null || condition.value === "") {
                errors.push("Value is required for this operator");
            }
        }
    }

    // Attribute-specific validation
    if (attribute) {
        // Check if attribute is secured
        if (attribute.isSecured) {
            warnings.push("This is a secured field. Ensure you have appropriate permissions.");
        }

        // Type-specific validation
        switch (attribute.attributeType) {
            case AttributeType.String:
            case AttributeType.Memo:
                if (attribute.maxLength && typeof condition.value === "string") {
                    if (condition.value.length > attribute.maxLength) {
                        errors.push(`Value exceeds maximum length of ${attribute.maxLength}`);
                    }
                }
                
                // Check for wildcards at start of string
                if (typeof condition.value === "string" && condition.value.startsWith("*")) {
                    warnings.push("Wildcard at start of string may impact query performance");
                    suggestions.push("Consider using 'Begins With' operator if possible");
                }
                break;

            case AttributeType.Integer:
            case AttributeType.BigInt:
                if (typeof condition.value === "number" && !Number.isInteger(condition.value)) {
                    errors.push("Value must be an integer");
                }
                break;

            case AttributeType.Decimal:
            case AttributeType.Double:
            case AttributeType.Money:
                if (typeof condition.value !== "number" || isNaN(condition.value)) {
                    errors.push("Value must be a valid number");
                }
                break;

            case AttributeType.DateTime:
                if (condition.value && typeof condition.value === "string") {
                    const date = new Date(condition.value);
                    if (isNaN(date.getTime())) {
                        errors.push("Value must be a valid date");
                    }
                }
                break;

            case AttributeType.Boolean:
                if (typeof condition.value !== "boolean") {
                    errors.push("Value must be true or false");
                }
                break;

            case AttributeType.Picklist:
            case AttributeType.MultiSelectPicklist:
                if (attribute.options && attribute.options.length > 0) {
                    const validValues = new Set(attribute.options.map((o) => o.value));
                    
                    if (multiValueOperators.has(condition.operator)) {
                        const invalidValues = (condition.values || []).filter(
                            (v) => !validValues.has(v as number)
                        );
                        if (invalidValues.length > 0) {
                            errors.push(`Invalid option values: ${invalidValues.join(", ")}`);
                        }
                    } else {
                        if (!validValues.has(condition.value as number)) {
                            errors.push("Value is not a valid option");
                        }
                    }
                }
                break;

            case AttributeType.Lookup:
            case AttributeType.Customer:
            case AttributeType.Owner:
                // Validate GUID format if value is a string
                if (typeof condition.value === "string" && condition.value.length > 0) {
                    const guidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
                    if (!guidPattern.test(condition.value)) {
                        errors.push("Value must be a valid GUID");
                    }
                }
                break;
        }

        // Operator compatibility with attribute type
        const incompatibleOperators = getIncompatibleOperators(attribute.attributeType, condition.operator);
        if (incompatibleOperators) {
            warnings.push(`Operator '${condition.operator}' may not be optimal for ${attribute.attributeType} fields`);
            suggestions.push(incompatibleOperators);
        }
    }

    // Performance hints
    if (condition.operator === ConditionOperator.Contains && typeof condition.value === "string") {
        if (condition.value.length < 3) {
            warnings.push("Short search terms may impact performance");
            suggestions.push("Consider using longer search terms for better performance");
        }
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings,
        suggestions
    };
}

/**
 * Validates an entire query group
 */
export function validateQueryGroup(group: IQueryGroup): IConditionValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Validate all conditions
    group.conditions.forEach((condition, index) => {
        const result = validateCondition(condition);
        if (!result.isValid) {
            errors.push(`Condition ${index + 1}: ${result.errors.join(", ")}`);
        }
        warnings.push(...result.warnings.map((w) => `Condition ${index + 1}: ${w}`));
        suggestions.push(...result.suggestions.map((s) => `Condition ${index + 1}: ${s}`));
    });

    // Validate nested groups
    if (group.groups) {
        group.groups.forEach((nestedGroup, index) => {
            const result = validateQueryGroup(nestedGroup);
            if (!result.isValid) {
                errors.push(`Group ${index + 1}: ${result.errors.join(", ")}`);
            }
            warnings.push(...result.warnings.map((w) => `Group ${index + 1}: ${w}`));
            suggestions.push(...result.suggestions.map((s) => `Group ${index + 1}: ${s}`));
        });
    }

    // Check for empty groups
    if (group.conditions.length === 0 && (!group.groups || group.groups.length === 0)) {
        warnings.push("Group is empty");
    }

    // Check for logical conflicts
    const conflicts = detectLogicalConflicts(group);
    if (conflicts.length > 0) {
        warnings.push(...conflicts);
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings,
        suggestions
    };
}

/**
 * Detects logical conflicts in conditions
 */
function detectLogicalConflicts(group: IQueryGroup): string[] {
    const conflicts: string[] = [];

    // Check for contradictory conditions on the same attribute
    const attributeConditions = new Map<string, IQueryCondition[]>();
    
    group.conditions.forEach((condition) => {
        const key = condition.attributeName;
        const existing = attributeConditions.get(key) || [];
        existing.push(condition);
        attributeConditions.set(key, existing);
    });

    attributeConditions.forEach((conditions, attributeName) => {
        if (conditions.length > 1 && group.operator === "and") {
            // Check for contradictory operators
            const hasEqual = conditions.some((c) => c.operator === ConditionOperator.Equal);
            const hasNotEqual = conditions.some((c) => c.operator === ConditionOperator.NotEqual);
            const hasNull = conditions.some((c) => c.operator === ConditionOperator.Null);
            const hasNotNull = conditions.some((c) => c.operator === ConditionOperator.NotNull);

            if (hasNull && hasNotNull) {
                conflicts.push(`Attribute '${attributeName}' has conflicting null checks`);
            }

            if (hasEqual && hasNotEqual) {
                const equalValues = conditions
                    .filter((c) => c.operator === ConditionOperator.Equal)
                    .map((c) => c.value);
                const notEqualValues = conditions
                    .filter((c) => c.operator === ConditionOperator.NotEqual)
                    .map((c) => c.value);

                const overlap = equalValues.some((v) => notEqualValues.includes(v));
                if (overlap) {
                    conflicts.push(`Attribute '${attributeName}' has conflicting equal/not-equal conditions`);
                }
            }
        }
    });

    return conflicts;
}

/**
 * Gets incompatible operator suggestions
 */
function getIncompatibleOperators(attributeType: AttributeType, operator: ConditionOperator): string | null {
    const stringOperators = new Set([
        ConditionOperator.Contains,
        ConditionOperator.DoesNotContain,
        ConditionOperator.BeginsWith,
        ConditionOperator.EndsWith
    ]);

    const numericOperators = new Set([
        ConditionOperator.GreaterThan,
        ConditionOperator.GreaterEqual,
        ConditionOperator.LessThan,
        ConditionOperator.LessEqual
    ]);

    if (stringOperators.has(operator)) {
        if (attributeType !== AttributeType.String && attributeType !== AttributeType.Memo) {
            return "Consider using equality operators for non-string fields";
        }
    }

    if (numericOperators.has(operator)) {
        const numericTypes = new Set([
            AttributeType.Integer,
            AttributeType.BigInt,
            AttributeType.Decimal,
            AttributeType.Double,
            AttributeType.Money,
            AttributeType.DateTime
        ]);
        if (!numericTypes.has(attributeType)) {
            return "Comparison operators work best with numeric or date fields";
        }
    }

    return null;
}

// Made with Bob