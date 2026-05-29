import {
    validateAggregateQuery,
    validateAggregateExpression,
    validateGroupBy,
    isExpensiveAggregateQuery,
    suggestAggregateOptimizations
} from "./aggregateValidator";
import {
    IAggregateQuery,
    AggregateType,
    DateGrouping,
    IEntityMetadata,
    AttributeType,
    RequirementLevel,
    LogicalOperator
} from "../types";

const mockEntityMetadata: IEntityMetadata = {
    logicalName: "brcicls_appointment",
    displayName: "Appointment",
    primaryIdAttribute: "brcicls_appointmentid",
    primaryNameAttribute: "brcicls_name",
    isCustomEntity: true,
    objectTypeCode: 10001,
    attributes: [
        {
            logicalName: "brcicls_appointmentid",
            displayName: "Appointment ID",
            attributeType: AttributeType.Uniqueidentifier,
            isValidForRead: true,
            isSecured: false,
            requiredLevel: RequirementLevel.SystemRequired
        },
        {
            logicalName: "brcicls_totalcost",
            displayName: "Total Cost",
            attributeType: AttributeType.Money,
            isValidForRead: true,
            isSecured: false,
            requiredLevel: RequirementLevel.None
        },
        {
            logicalName: "brcicls_appointmentdate",
            displayName: "Appointment Date",
            attributeType: AttributeType.DateTime,
            isValidForRead: true,
            isSecured: false,
            requiredLevel: RequirementLevel.None
        },
        {
            logicalName: "statuscode",
            displayName: "Status",
            attributeType: AttributeType.Picklist,
            isValidForRead: true,
            isSecured: false,
            requiredLevel: RequirementLevel.None
        },
        {
            logicalName: "brcicls_name",
            displayName: "Name",
            attributeType: AttributeType.String,
            isValidForRead: true,
            isSecured: false,
            requiredLevel: RequirementLevel.None
        }
    ]
};

describe("aggregateValidator", () => {
    describe("validateAggregateQuery", () => {
        it("should validate a valid aggregate query", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total_revenue"
                    }
                ],
                groupBy: []
            };

            const result = validateAggregateQuery(query, mockEntityMetadata);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it("should fail when no aggregates or group by", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [],
                groupBy: []
            };

            const result = validateAggregateQuery(query);

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain(
                "Aggregate query must contain at least one aggregate expression or group-by clause."
            );
        });

        it("should fail when entity name is missing", () => {
            const query: IAggregateQuery = {
                entityName: "",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total"
                    }
                ],
                groupBy: []
            };

            const result = validateAggregateQuery(query);

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain("Entity name is required.");
        });

        it("should detect duplicate aliases", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total"
                    },
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Avg,
                        alias: "total"
                    }
                ],
                groupBy: []
            };

            const result = validateAggregateQuery(query);

            expect(result.isValid).toBe(false);
            expect(result.errors.some((e) => e.includes("Duplicate aliases"))).toBe(true);
        });

        it("should validate order by references", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total"
                    }
                ],
                groupBy: [],
                orderBy: [
                    {
                        alias: "nonexistent",
                        direction: "desc"
                    }
                ]
            };

            const result = validateAggregateQuery(query);

            expect(result.isValid).toBe(false);
            expect(result.errors.some((e) => e.includes('Alias "nonexistent" not found'))).toBe(true);
        });

        it("should warn about aggregating without group by", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total"
                    }
                ],
                groupBy: []
            };

            const result = validateAggregateQuery(query);

            expect(result.warnings).toContain(
                "Aggregating without group-by will return a single row with overall totals."
            );
        });

        it("should warn about too many group by attributes", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total"
                    }
                ],
                groupBy: [
                    { attribute: "attr1", alias: "a1" },
                    { attribute: "attr2", alias: "a2" },
                    { attribute: "attr3", alias: "a3" },
                    { attribute: "attr4", alias: "a4" }
                ]
            };

            const result = validateAggregateQuery(query);

            expect(result.warnings.some((w) => w.includes("more than 3 attributes"))).toBe(true);
        });
    });

    describe("validateAggregateExpression", () => {
        it("should validate a valid sum aggregate", () => {
            const aggregate = {
                attribute: "brcicls_totalcost",
                aggregateType: AggregateType.Sum,
                alias: "total_revenue"
            };

            const errors = validateAggregateExpression(aggregate, mockEntityMetadata);

            expect(errors).toHaveLength(0);
        });

        it("should fail when alias is missing", () => {
            const aggregate = {
                attribute: "brcicls_totalcost",
                aggregateType: AggregateType.Sum,
                alias: ""
            };

            const errors = validateAggregateExpression(aggregate);

            expect(errors).toContain("Alias is required.");
        });

        it("should fail when alias has invalid characters", () => {
            const aggregate = {
                attribute: "brcicls_totalcost",
                aggregateType: AggregateType.Sum,
                alias: "total-revenue"
            };

            const errors = validateAggregateExpression(aggregate);

            expect(errors.some((e) => e.includes("must start with a letter"))).toBe(true);
        });

        it("should fail when attribute is missing for non-count aggregates", () => {
            const aggregate = {
                attribute: "",
                aggregateType: AggregateType.Sum,
                alias: "total"
            };

            const errors = validateAggregateExpression(aggregate);

            expect(errors.some((e) => e.includes("requires an attribute"))).toBe(true);
        });

        it("should fail when sum is applied to non-numeric attribute", () => {
            const aggregate = {
                attribute: "brcicls_name",
                aggregateType: AggregateType.Sum,
                alias: "total"
            };

            const errors = validateAggregateExpression(aggregate, mockEntityMetadata);

            expect(errors.some((e) => e.includes("only be applied to numeric attributes"))).toBe(true);
        });

        it("should fail when avg is applied to non-numeric attribute", () => {
            const aggregate = {
                attribute: "statuscode",
                aggregateType: AggregateType.Avg,
                alias: "avg"
            };

            const errors = validateAggregateExpression(aggregate, mockEntityMetadata);

            expect(errors.some((e) => e.includes("only be applied to numeric attributes"))).toBe(true);
        });

        it("should fail when attribute not found in entity", () => {
            const aggregate = {
                attribute: "nonexistent_field",
                aggregateType: AggregateType.Sum,
                alias: "total"
            };

            const errors = validateAggregateExpression(aggregate, mockEntityMetadata);

            expect(errors.some((e) => e.includes("not found in entity"))).toBe(true);
        });

        it("should fail when distinct is used with count", () => {
            const aggregate = {
                attribute: "",
                aggregateType: AggregateType.Count,
                alias: "count",
                distinct: true
            };

            const errors = validateAggregateExpression(aggregate);

            expect(errors.some((e) => e.includes("DISTINCT is not applicable to Count"))).toBe(true);
        });

        it("should allow min/max on datetime attributes", () => {
            const aggregate = {
                attribute: "brcicls_appointmentdate",
                aggregateType: AggregateType.Max,
                alias: "latest_date"
            };

            const errors = validateAggregateExpression(aggregate, mockEntityMetadata);

            expect(errors).toHaveLength(0);
        });
    });

    describe("validateGroupBy", () => {
        it("should validate a valid group by", () => {
            const groupBy = {
                attribute: "statuscode",
                alias: "status"
            };

            const errors = validateGroupBy(groupBy, mockEntityMetadata);

            expect(errors).toHaveLength(0);
        });

        it("should fail when attribute is missing", () => {
            const groupBy = {
                attribute: "",
                alias: "status"
            };

            const errors = validateGroupBy(groupBy);

            expect(errors).toContain("Attribute is required for group-by.");
        });

        it("should fail when alias is missing", () => {
            const groupBy = {
                attribute: "statuscode",
                alias: ""
            };

            const errors = validateGroupBy(groupBy);

            expect(errors).toContain("Alias is required.");
        });

        it("should fail when date grouping on non-datetime attribute", () => {
            const groupBy = {
                attribute: "brcicls_totalcost",
                alias: "cost",
                dateGrouping: DateGrouping.Month
            };

            const errors = validateGroupBy(groupBy, mockEntityMetadata);

            expect(errors.some((e) => e.includes("only be applied to DateTime attributes"))).toBe(true);
        });

        it("should allow date grouping on datetime attribute", () => {
            const groupBy = {
                attribute: "brcicls_appointmentdate",
                alias: "month",
                dateGrouping: DateGrouping.Month
            };

            const errors = validateGroupBy(groupBy, mockEntityMetadata);

            expect(errors).toHaveLength(0);
        });
    });

    describe("isExpensiveAggregateQuery", () => {
        it("should detect expensive query with no filters and many groups", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total"
                    }
                ],
                groupBy: [
                    { attribute: "attr1", alias: "a1" },
                    { attribute: "attr2", alias: "a2" },
                    { attribute: "attr3", alias: "a3" }
                ]
            };

            expect(isExpensiveAggregateQuery(query)).toBe(true);
        });

        it("should detect expensive query with many aggregates", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: Array(6).fill({
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Sum,
                    alias: "total"
                }),
                groupBy: []
            };

            expect(isExpensiveAggregateQuery(query)).toBe(true);
        });

        it("should not flag simple queries as expensive", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total"
                    }
                ],
                groupBy: [{ attribute: "statuscode", alias: "status" }],
                filter: {
                    id: "filter1",
                    operator: LogicalOperator.And,
                    conditions: [
                        {
                            id: "cond1",
                            entityName: "brcicls_appointment",
                            attributeName: "statuscode",
                            operator: "Equal" as any,
                            value: 1
                        }
                    ]
                }
            };

            expect(isExpensiveAggregateQuery(query)).toBe(false);
        });
    });

    describe("suggestAggregateOptimizations", () => {
        it("should suggest adding filters when none exist", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total"
                    }
                ],
                groupBy: []
            };

            const suggestions = suggestAggregateOptimizations(query);

            expect(suggestions.some((s) => s.includes("Add filters"))).toBe(true);
        });

        it("should suggest reducing group by attributes", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total"
                    }
                ],
                groupBy: [
                    { attribute: "attr1", alias: "a1" },
                    { attribute: "attr2", alias: "a2" },
                    { attribute: "attr3", alias: "a3" },
                    { attribute: "attr4", alias: "a4" }
                ]
            };

            const suggestions = suggestAggregateOptimizations(query);

            expect(suggestions.some((s) => s.includes("reducing the number of group-by"))).toBe(true);
        });

        it("should suggest adding TOP clause", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total"
                    }
                ],
                groupBy: [{ attribute: "statuscode", alias: "status" }]
            };

            const suggestions = suggestAggregateOptimizations(query);

            expect(suggestions.some((s) => s.includes("adding a TOP clause"))).toBe(true);
        });
    });
});

// Made with Bob