import { IQueryCondition, IQueryGroup, LogicalOperator } from "../types";

/**
 * Generates a unique ID for conditions and groups.
 */
export function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Duplicates a condition with a new ID.
 * @param condition - The condition to duplicate
 * @returns A new condition with the same properties but a new ID
 */
export function duplicateCondition(condition: IQueryCondition): IQueryCondition {
    return {
        ...condition,
        id: generateId()
    };
}

/**
 * Duplicates an entire query group including all nested conditions and groups.
 * @param group - The group to duplicate
 * @returns A new group with new IDs for all conditions and nested groups
 */
export function duplicateGroup(group: IQueryGroup): IQueryGroup {
    return {
        ...group,
        id: generateId(),
        conditions: group.conditions.map(duplicateCondition),
        groups: group.groups?.map(duplicateGroup)
    };
}

/**
 * Moves a condition up in the conditions array.
 * @param conditions - The array of conditions
 * @param index - The index of the condition to move up
 * @returns A new array with the condition moved up
 */
export function moveConditionUp(conditions: IQueryCondition[], index: number): IQueryCondition[] {
    if (index <= 0 || index >= conditions.length) {
        return conditions;
    }

    const newConditions = [...conditions];
    [newConditions[index - 1], newConditions[index]] = [newConditions[index], newConditions[index - 1]];
    return newConditions;
}

/**
 * Moves a condition down in the conditions array.
 * @param conditions - The array of conditions
 * @param index - The index of the condition to move down
 * @returns A new array with the condition moved down
 */
export function moveConditionDown(conditions: IQueryCondition[], index: number): IQueryCondition[] {
    if (index < 0 || index >= conditions.length - 1) {
        return conditions;
    }

    const newConditions = [...conditions];
    [newConditions[index], newConditions[index + 1]] = [newConditions[index + 1], newConditions[index]];
    return newConditions;
}

/**
 * Reorders a condition to a new position.
 * @param conditions - The array of conditions
 * @param fromIndex - The current index of the condition
 * @param toIndex - The target index for the condition
 * @returns A new array with the condition reordered
 */
export function reorderCondition(
    conditions: IQueryCondition[],
    fromIndex: number,
    toIndex: number
): IQueryCondition[] {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || 
        fromIndex >= conditions.length || toIndex >= conditions.length) {
        return conditions;
    }

    const newConditions = [...conditions];
    const [movedCondition] = newConditions.splice(fromIndex, 1);
    newConditions.splice(toIndex, 0, movedCondition);
    return newConditions;
}

/**
 * Toggles the enabled state of a condition.
 * @param condition - The condition to toggle
 * @returns A new condition with the enabled state toggled
 */
export function toggleConditionEnabled(condition: IQueryCondition): IQueryCondition {
    return {
        ...condition,
        enabled: !(condition.enabled ?? true)
    };
}

/**
 * Toggles the enabled state of multiple conditions.
 * @param conditions - The array of conditions
 * @param indices - The indices of conditions to toggle
 * @returns A new array with the specified conditions toggled
 */
export function toggleMultipleConditions(
    conditions: IQueryCondition[],
    indices: number[]
): IQueryCondition[] {
    const newConditions = [...conditions];
    indices.forEach((index) => {
        if (index >= 0 && index < newConditions.length) {
            newConditions[index] = toggleConditionEnabled(newConditions[index]);
        }
    });
    return newConditions;
}

/**
 * Deletes multiple conditions by their indices.
 * @param conditions - The array of conditions
 * @param indices - The indices of conditions to delete
 * @returns A new array with the specified conditions removed
 */
export function deleteMultipleConditions(
    conditions: IQueryCondition[],
    indices: number[]
): IQueryCondition[] {
    const indicesToDelete = new Set(indices);
    return conditions.filter((_, index) => !indicesToDelete.has(index));
}

/**
 * Extracts selected conditions into a new group.
 * @param conditions - The array of conditions
 * @param indices - The indices of conditions to extract
 * @param operator - The logical operator for the new group
 * @returns An object with the new group and remaining conditions
 */
export function extractConditionsToGroup(
    conditions: IQueryCondition[],
    indices: number[],
    operator: LogicalOperator
): { newGroup: IQueryGroup; remainingConditions: IQueryCondition[] } {
    const indicesToExtract = new Set(indices);
    const extractedConditions: IQueryCondition[] = [];
    const remainingConditions: IQueryCondition[] = [];

    conditions.forEach((condition, index) => {
        if (indicesToExtract.has(index)) {
            extractedConditions.push(condition);
        } else {
            remainingConditions.push(condition);
        }
    });

    const newGroup: IQueryGroup = {
        id: generateId(),
        operator,
        conditions: extractedConditions,
        groups: []
    };

    return { newGroup, remainingConditions };
}

/**
 * Counts the total number of conditions in a group (including nested groups).
 * @param group - The group to count conditions in
 * @returns The total number of conditions
 */
export function countConditions(group: IQueryGroup): number {
    let count = group.conditions.length;
    if (group.groups) {
        group.groups.forEach((nestedGroup) => {
            count += countConditions(nestedGroup);
        });
    }
    return count;
}

/**
 * Finds a condition by ID in a group (including nested groups).
 * @param group - The group to search in
 * @param conditionId - The ID of the condition to find
 * @returns The condition if found, undefined otherwise
 */
export function findConditionById(group: IQueryGroup, conditionId: string): IQueryCondition | undefined {
    const condition = group.conditions.find((c) => c.id === conditionId);
    if (condition) {
        return condition;
    }

    if (group.groups) {
        for (const nestedGroup of group.groups) {
            const found = findConditionById(nestedGroup, conditionId);
            if (found) {
                return found;
            }
        }
    }

    return undefined;
}

/**
 * Validates that all conditions in a group are properly formed.
 * @param group - The group to validate
 * @returns An array of validation error messages
 */
export function validateConditions(group: IQueryGroup): string[] {
    const errors: string[] = [];

    group.conditions.forEach((condition, index) => {
        if (!condition.id) {
            errors.push(`Condition at index ${index} is missing an ID`);
        }
        if (!condition.entityName) {
            errors.push(`Condition ${condition.id} is missing an entity name`);
        }
        if (!condition.attributeName) {
            errors.push(`Condition ${condition.id} is missing an attribute name`);
        }
        if (!condition.operator) {
            errors.push(`Condition ${condition.id} is missing an operator`);
        }
    });

    if (group.groups) {
        group.groups.forEach((nestedGroup) => {
            errors.push(...validateConditions(nestedGroup));
        });
    }

    return errors;
}

// Made with Bob