import {
    duplicateCondition,
    duplicateGroup,
    moveConditionUp,
    moveConditionDown,
    reorderCondition,
    toggleConditionEnabled,
    deleteMultipleConditions,
    extractConditionsToGroup,
    countConditions,
    findConditionById,
    validateConditions
} from "./conditionOperations";
import { IQueryCondition, IQueryGroup, ConditionOperator, LogicalOperator } from "../types";

describe("conditionOperations", () => {
    const mockCondition: IQueryCondition = {
        id: "cond-1",
        entityName: "account",
        attributeName: "name",
        operator: ConditionOperator.Equal,
        value: "Test",
        enabled: true
    };

    const mockGroup: IQueryGroup = {
        id: "group-1",
        operator: LogicalOperator.And,
        conditions: [
            { ...mockCondition, id: "cond-1" },
            { ...mockCondition, id: "cond-2", attributeName: "city" }
        ],
        groups: []
    };

    describe("duplicateCondition", () => {
        it("should create a copy with new ID", () => {
            const duplicate = duplicateCondition(mockCondition);
            
            expect(duplicate.id).not.toBe(mockCondition.id);
            expect(duplicate.entityName).toBe(mockCondition.entityName);
            expect(duplicate.attributeName).toBe(mockCondition.attributeName);
            expect(duplicate.operator).toBe(mockCondition.operator);
            expect(duplicate.value).toBe(mockCondition.value);
        });

        it("should preserve all properties", () => {
            const conditionWithComment: IQueryCondition = {
                ...mockCondition,
                comment: "Test comment",
                caseSensitive: true
            };
            
            const duplicate = duplicateCondition(conditionWithComment);
            expect(duplicate.comment).toBe("Test comment");
            expect(duplicate.caseSensitive).toBe(true);
        });
    });

    describe("duplicateGroup", () => {
        it("should create a copy with new IDs", () => {
            const duplicate = duplicateGroup(mockGroup);
            
            expect(duplicate.id).not.toBe(mockGroup.id);
            expect(duplicate.conditions.length).toBe(mockGroup.conditions.length);
            expect(duplicate.conditions[0].id).not.toBe(mockGroup.conditions[0].id);
            expect(duplicate.conditions[1].id).not.toBe(mockGroup.conditions[1].id);
        });

        it("should handle nested groups", () => {
            const nestedGroup: IQueryGroup = {
                ...mockGroup,
                groups: [mockGroup]
            };
            
            const duplicate = duplicateGroup(nestedGroup);
            expect(duplicate.groups).toBeDefined();
            expect(duplicate.groups![0].id).not.toBe(mockGroup.id);
        });
    });

    describe("moveConditionUp", () => {
        it("should move condition up", () => {
            const conditions = [
                { ...mockCondition, id: "1" },
                { ...mockCondition, id: "2" },
                { ...mockCondition, id: "3" }
            ];
            
            const result = moveConditionUp(conditions, 1);
            expect(result[0].id).toBe("2");
            expect(result[1].id).toBe("1");
            expect(result[2].id).toBe("3");
        });

        it("should not move first condition", () => {
            const conditions = [
                { ...mockCondition, id: "1" },
                { ...mockCondition, id: "2" }
            ];
            
            const result = moveConditionUp(conditions, 0);
            expect(result).toEqual(conditions);
        });
    });

    describe("moveConditionDown", () => {
        it("should move condition down", () => {
            const conditions = [
                { ...mockCondition, id: "1" },
                { ...mockCondition, id: "2" },
                { ...mockCondition, id: "3" }
            ];
            
            const result = moveConditionDown(conditions, 1);
            expect(result[0].id).toBe("1");
            expect(result[1].id).toBe("3");
            expect(result[2].id).toBe("2");
        });

        it("should not move last condition", () => {
            const conditions = [
                { ...mockCondition, id: "1" },
                { ...mockCondition, id: "2" }
            ];
            
            const result = moveConditionDown(conditions, 1);
            expect(result).toEqual(conditions);
        });
    });

    describe("reorderCondition", () => {
        it("should reorder condition to new position", () => {
            const conditions = [
                { ...mockCondition, id: "1" },
                { ...mockCondition, id: "2" },
                { ...mockCondition, id: "3" }
            ];
            
            const result = reorderCondition(conditions, 0, 2);
            expect(result[0].id).toBe("2");
            expect(result[1].id).toBe("3");
            expect(result[2].id).toBe("1");
        });

        it("should handle same position", () => {
            const conditions = [
                { ...mockCondition, id: "1" },
                { ...mockCondition, id: "2" }
            ];
            
            const result = reorderCondition(conditions, 0, 0);
            expect(result).toEqual(conditions);
        });
    });

    describe("toggleConditionEnabled", () => {
        it("should toggle enabled state", () => {
            const enabled = toggleConditionEnabled(mockCondition);
            expect(enabled.enabled).toBe(false);
            
            const disabled = toggleConditionEnabled(enabled);
            expect(disabled.enabled).toBe(true);
        });

        it("should default to true when undefined", () => {
            const condition = { ...mockCondition, enabled: undefined };
            const result = toggleConditionEnabled(condition);
            expect(result.enabled).toBe(false);
        });
    });

    describe("deleteMultipleConditions", () => {
        it("should delete specified conditions", () => {
            const conditions = [
                { ...mockCondition, id: "1" },
                { ...mockCondition, id: "2" },
                { ...mockCondition, id: "3" }
            ];
            
            const result = deleteMultipleConditions(conditions, [0, 2]);
            expect(result.length).toBe(1);
            expect(result[0].id).toBe("2");
        });

        it("should handle empty indices", () => {
            const conditions = [
                { ...mockCondition, id: "1" },
                { ...mockCondition, id: "2" }
            ];
            
            const result = deleteMultipleConditions(conditions, []);
            expect(result).toEqual(conditions);
        });
    });

    describe("extractConditionsToGroup", () => {
        it("should extract conditions to new group", () => {
            const conditions = [
                { ...mockCondition, id: "1" },
                { ...mockCondition, id: "2" },
                { ...mockCondition, id: "3" }
            ];
            
            const { newGroup, remainingConditions } = extractConditionsToGroup(
                conditions,
                [0, 2],
                LogicalOperator.Or
            );
            
            expect(newGroup.conditions.length).toBe(2);
            expect(newGroup.conditions[0].id).toBe("1");
            expect(newGroup.conditions[1].id).toBe("3");
            expect(newGroup.operator).toBe(LogicalOperator.Or);
            expect(remainingConditions.length).toBe(1);
            expect(remainingConditions[0].id).toBe("2");
        });
    });

    describe("countConditions", () => {
        it("should count conditions in group", () => {
            expect(countConditions(mockGroup)).toBe(2);
        });

        it("should count nested conditions", () => {
            const nestedGroup: IQueryGroup = {
                ...mockGroup,
                groups: [mockGroup]
            };
            
            expect(countConditions(nestedGroup)).toBe(4);
        });
    });

    describe("findConditionById", () => {
        it("should find condition by ID", () => {
            const found = findConditionById(mockGroup, "cond-1");
            expect(found).toBeDefined();
            expect(found?.id).toBe("cond-1");
        });

        it("should return undefined for non-existent ID", () => {
            const found = findConditionById(mockGroup, "non-existent");
            expect(found).toBeUndefined();
        });

        it("should find in nested groups", () => {
            const nestedGroup: IQueryGroup = {
                id: "parent",
                operator: LogicalOperator.And,
                conditions: [],
                groups: [mockGroup]
            };
            
            const found = findConditionById(nestedGroup, "cond-1");
            expect(found).toBeDefined();
            expect(found?.id).toBe("cond-1");
        });
    });

    describe("validateConditions", () => {
        it("should validate valid group", () => {
            const errors = validateConditions(mockGroup);
            expect(errors.length).toBe(0);
        });

        it("should detect missing fields", () => {
            const invalidGroup: IQueryGroup = {
                id: "group-1",
                operator: LogicalOperator.And,
                conditions: [
                    { ...mockCondition, attributeName: "" }
                ],
                groups: []
            };
            
            const errors = validateConditions(invalidGroup);
            expect(errors.length).toBeGreaterThan(0);
            expect(errors[0]).toContain("missing an attribute name");
        });
    });
});

// Made with Bob