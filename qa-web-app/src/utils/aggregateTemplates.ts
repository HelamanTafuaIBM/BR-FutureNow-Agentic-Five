import {
    IAggregateTemplate,
    IAggregateQuery,
    AggregateType,
    DateGrouping,
    LogicalOperator
} from "../types";

/**
 * Common aggregate query templates for quick access.
 */
export const aggregateTemplates: IAggregateTemplate[] = [
    {
        id: "count-by-status",
        name: "Count Records by Status",
        description: "Count the number of records grouped by their status",
        entityName: "brcicls_appointment",
        query: {
            entityName: "brcicls_appointment",
            aggregates: [
                {
                    attribute: "brcicls_appointmentid",
                    aggregateType: AggregateType.CountColumn,
                    alias: "record_count"
                }
            ],
            groupBy: [
                {
                    attribute: "statuscode",
                    alias: "status"
                }
            ],
            orderBy: [
                {
                    alias: "record_count",
                    direction: "desc"
                }
            ]
        }
    },
    {
        id: "revenue-by-month",
        name: "Sum Revenue by Month",
        description: "Calculate total revenue grouped by month",
        entityName: "brcicls_appointment",
        query: {
            entityName: "brcicls_appointment",
            aggregates: [
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Sum,
                    alias: "total_revenue"
                },
                {
                    attribute: "brcicls_appointmentid",
                    aggregateType: AggregateType.CountColumn,
                    alias: "appointment_count"
                }
            ],
            groupBy: [
                {
                    attribute: "brcicls_appointmentdate",
                    alias: "month",
                    dateGrouping: DateGrouping.Month
                }
            ],
            orderBy: [
                {
                    alias: "month",
                    direction: "desc"
                }
            ]
        }
    },
    {
        id: "average-by-customer",
        name: "Average Order Value by Customer",
        description: "Calculate average order value for each customer",
        entityName: "brcicls_appointment",
        query: {
            entityName: "brcicls_appointment",
            aggregates: [
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Avg,
                    alias: "avg_order_value"
                },
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Sum,
                    alias: "total_spent"
                },
                {
                    attribute: "brcicls_appointmentid",
                    aggregateType: AggregateType.CountColumn,
                    alias: "order_count"
                }
            ],
            groupBy: [
                {
                    attribute: "brcicls_clientid",
                    alias: "customer"
                }
            ],
            orderBy: [
                {
                    alias: "total_spent",
                    direction: "desc"
                }
            ],
            top: 10
        }
    },
    {
        id: "top-customers-revenue",
        name: "Top 10 Customers by Revenue",
        description: "Find the top 10 customers by total revenue",
        entityName: "brcicls_appointment",
        query: {
            entityName: "brcicls_appointment",
            aggregates: [
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Sum,
                    alias: "total_revenue"
                },
                {
                    attribute: "brcicls_appointmentid",
                    aggregateType: AggregateType.CountColumn,
                    alias: "appointment_count"
                }
            ],
            groupBy: [
                {
                    attribute: "brcicls_clientid",
                    alias: "client"
                }
            ],
            orderBy: [
                {
                    alias: "total_revenue",
                    direction: "desc"
                }
            ],
            top: 10
        }
    },
    {
        id: "records-per-day",
        name: "Records Created Per Day",
        description: "Count records created each day",
        entityName: "brcicls_appointment",
        query: {
            entityName: "brcicls_appointment",
            aggregates: [
                {
                    attribute: "brcicls_appointmentid",
                    aggregateType: AggregateType.CountColumn,
                    alias: "daily_count"
                }
            ],
            groupBy: [
                {
                    attribute: "createdon",
                    alias: "created_date",
                    dateGrouping: DateGrouping.Day
                }
            ],
            orderBy: [
                {
                    alias: "created_date",
                    direction: "desc"
                }
            ],
            top: 30
        }
    },
    {
        id: "min-max-values",
        name: "Min/Max Values by Category",
        description: "Find minimum and maximum values grouped by category",
        entityName: "brcicls_appointment",
        query: {
            entityName: "brcicls_appointment",
            aggregates: [
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Min,
                    alias: "min_cost"
                },
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Max,
                    alias: "max_cost"
                },
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Avg,
                    alias: "avg_cost"
                },
                {
                    attribute: "brcicls_appointmentid",
                    aggregateType: AggregateType.CountColumn,
                    alias: "count"
                }
            ],
            groupBy: [
                {
                    attribute: "statuscode",
                    alias: "status"
                }
            ],
            orderBy: [
                {
                    alias: "avg_cost",
                    direction: "desc"
                }
            ]
        }
    },
    {
        id: "quarterly-summary",
        name: "Quarterly Summary",
        description: "Summarize key metrics by quarter",
        entityName: "brcicls_appointment",
        query: {
            entityName: "brcicls_appointment",
            aggregates: [
                {
                    attribute: "brcicls_appointmentid",
                    aggregateType: AggregateType.CountColumn,
                    alias: "total_appointments"
                },
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Sum,
                    alias: "total_revenue"
                },
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Avg,
                    alias: "avg_revenue"
                }
            ],
            groupBy: [
                {
                    attribute: "brcicls_appointmentdate",
                    alias: "quarter",
                    dateGrouping: DateGrouping.Quarter
                }
            ],
            orderBy: [
                {
                    alias: "quarter",
                    direction: "desc"
                }
            ]
        }
    },
    {
        id: "overall-totals",
        name: "Overall Totals",
        description: "Calculate overall totals without grouping",
        entityName: "brcicls_appointment",
        query: {
            entityName: "brcicls_appointment",
            aggregates: [
                {
                    attribute: "brcicls_appointmentid",
                    aggregateType: AggregateType.CountColumn,
                    alias: "total_count"
                },
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Sum,
                    alias: "total_revenue"
                },
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Avg,
                    alias: "avg_revenue"
                },
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Min,
                    alias: "min_revenue"
                },
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Max,
                    alias: "max_revenue"
                }
            ],
            groupBy: []
        }
    },
    {
        id: "distinct-count",
        name: "Distinct Customer Count",
        description: "Count unique customers with orders",
        entityName: "brcicls_appointment",
        query: {
            entityName: "brcicls_appointment",
            aggregates: [
                {
                    attribute: "brcicls_clientid",
                    aggregateType: AggregateType.CountColumn,
                    alias: "unique_customers",
                    distinct: true
                },
                {
                    attribute: "brcicls_appointmentid",
                    aggregateType: AggregateType.CountColumn,
                    alias: "total_appointments"
                }
            ],
            groupBy: []
        }
    },
    {
        id: "year-over-year",
        name: "Year-over-Year Comparison",
        description: "Compare metrics year by year",
        entityName: "brcicls_appointment",
        query: {
            entityName: "brcicls_appointment",
            aggregates: [
                {
                    attribute: "brcicls_appointmentid",
                    aggregateType: AggregateType.CountColumn,
                    alias: "appointment_count"
                },
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Sum,
                    alias: "total_revenue"
                },
                {
                    attribute: "brcicls_totalcost",
                    aggregateType: AggregateType.Avg,
                    alias: "avg_revenue"
                }
            ],
            groupBy: [
                {
                    attribute: "brcicls_appointmentdate",
                    alias: "year",
                    dateGrouping: DateGrouping.Year
                }
            ],
            orderBy: [
                {
                    alias: "year",
                    direction: "desc"
                }
            ]
        }
    }
];

/**
 * Gets a template by ID.
 */
export function getAggregateTemplate(id: string): IAggregateTemplate | undefined {
    return aggregateTemplates.find((t) => t.id === id);
}

/**
 * Gets templates applicable to a specific entity.
 */
export function getTemplatesForEntity(entityName: string): IAggregateTemplate[] {
    return aggregateTemplates.filter((t) => t.entityName === entityName);
}

/**
 * Creates a custom aggregate query from a template with entity substitution.
 */
export function createQueryFromTemplate(
    templateId: string,
    targetEntityName: string,
    attributeMapping?: Record<string, string>
): IAggregateQuery | undefined {
    const template = getAggregateTemplate(templateId);
    if (!template) return undefined;

    const query: IAggregateQuery = {
        ...template.query,
        entityName: targetEntityName
    };

    // Apply attribute mapping if provided
    if (attributeMapping) {
        query.aggregates = query.aggregates.map((agg) => ({
            ...agg,
            attribute: attributeMapping[agg.attribute] || agg.attribute,
            entityName: targetEntityName
        }));

        query.groupBy = query.groupBy.map((group) => ({
            ...group,
            attribute: attributeMapping[group.attribute] || group.attribute,
            entityName: targetEntityName
        }));
    }

    return query;
}

// Made with Bob