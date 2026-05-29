import { mockEntities } from "../mockData";
import { mockClients, mockAppointments, mockPayments } from "../generateMockData";
import { buildFetchXml } from "../queryUtils";
import {
    AttributeType,
    ConditionOperator,
    IApiHealthResponse,
    IApiSchemaResponse,
    IExecuteQueryRequest,
    IQueryCondition,
    IQueryExecutionResult,
    IQueryGroup,
    LogicalOperator
} from "../types";

// Map entity names to their mock data
const mockDataMap: Record<string, Record<string, unknown>[]> = {
    "clients": mockClients,
    "appointments": mockAppointments,
    "payments": mockPayments
};

const delay = async (ms: number): Promise<void> =>
    new Promise((resolve) => setTimeout(resolve, ms));

export async function getHealth(): Promise<IApiHealthResponse> {
    await delay(150);

    return {
        status: "ok",
        timestamp: new Date().toISOString(),
        dataverseMode: "mock"
    };
}

export async function getSchema(): Promise<IApiSchemaResponse> {
    await delay(250);

    return {
        entities: mockEntities
    };
}

/**
 * Evaluate a single condition against a record
 */
function evaluateCondition(record: Record<string, unknown>, condition: IQueryCondition): boolean {
    const value = record[condition.attributeName];
    const conditionValue = condition.value;
    const conditionValues = condition.values;

    switch (condition.operator) {
        case ConditionOperator.Equal:
            return value === conditionValue || String(value) === String(conditionValue);
        
        case ConditionOperator.NotEqual:
            return value !== conditionValue && String(value) !== String(conditionValue);
        
        case ConditionOperator.Contains:
            return String(value).toLowerCase().includes(String(conditionValue).toLowerCase());
        
        case ConditionOperator.DoesNotContain:
            return !String(value).toLowerCase().includes(String(conditionValue).toLowerCase());
        
        case ConditionOperator.BeginsWith:
            return String(value).toLowerCase().startsWith(String(conditionValue).toLowerCase());
        
        case ConditionOperator.EndsWith:
            return String(value).toLowerCase().endsWith(String(conditionValue).toLowerCase());
        
        case ConditionOperator.GreaterThan:
            return Number(value) > Number(conditionValue);
        
        case ConditionOperator.GreaterEqual:
            return Number(value) >= Number(conditionValue);
        
        case ConditionOperator.LessThan:
            return Number(value) < Number(conditionValue);
        
        case ConditionOperator.LessEqual:
            return Number(value) <= Number(conditionValue);
        
        case ConditionOperator.In:
            if (conditionValues && Array.isArray(conditionValues)) {
                return conditionValues.some(v => value === v || String(value) === String(v));
            }
            return false;
        
        case ConditionOperator.NotIn:
            if (conditionValues && Array.isArray(conditionValues)) {
                return !conditionValues.some(v => value === v || String(value) === String(v));
            }
            return true;
        
        case ConditionOperator.Null:
            return value === null || value === undefined || value === "";
        
        case ConditionOperator.NotNull:
            return value !== null && value !== undefined && value !== "";
        
        case ConditionOperator.On:
        case ConditionOperator.Before:
        case ConditionOperator.After:
        case ConditionOperator.OnOrAfter:
        case ConditionOperator.OnOrBefore: {
            const recordDate = new Date(String(value));
            const conditionDate = new Date(String(conditionValue));
            
            if (isNaN(recordDate.getTime()) || isNaN(conditionDate.getTime())) {
                return false;
            }
            
            switch (condition.operator) {
                case ConditionOperator.On:
                    return recordDate.toDateString() === conditionDate.toDateString();
                case ConditionOperator.Before:
                    return recordDate < conditionDate;
                case ConditionOperator.After:
                    return recordDate > conditionDate;
                case ConditionOperator.OnOrAfter:
                    return recordDate >= conditionDate;
                case ConditionOperator.OnOrBefore:
                    return recordDate <= conditionDate;
                default:
                    return false;
            }
        }
        
        default:
            // For unsupported operators, default to equality check
            return value === conditionValue;
    }
}

/**
 * Evaluate a filter group against a record
 */
function evaluateGroup(record: Record<string, unknown>, group: IQueryGroup): boolean {
    const conditionResults = group.conditions.map(condition => evaluateCondition(record, condition));
    const groupResults = (group.groups || []).map(childGroup => evaluateGroup(record, childGroup));
    
    const allResults = [...conditionResults, ...groupResults];
    
    if (group.operator === LogicalOperator.Or) {
        return allResults.some(result => result === true);
    } else {
        // AND logic
        return allResults.every(result => result === true);
    }
}

export async function executeQuery(request: IExecuteQueryRequest): Promise<IQueryExecutionResult> {
    await delay(400);

    const fetchXml = buildFetchXml(request.query);
    
    // Get mock data for the entity
    const allRecords = mockDataMap[request.query.entityName] || [];
    
    // Apply filter conditions
    const filteredRecords = allRecords.filter(record =>
        evaluateGroup(record, request.query.filter)
    );
    
    // Apply top limit if specified
    const top = request.query.top || 50;
    const records = filteredRecords.slice(0, top);
    
    return {
        records,
        totalCount: filteredRecords.length,
        executionTime: 400,
        fetchXml,
        hasMorePages: filteredRecords.length > records.length,
        queryHash: `${request.query.entityName}-${request.query.filter.id}`
    };
}

// Made with Bob
