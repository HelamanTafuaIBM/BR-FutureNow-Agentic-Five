import { buildAggregateFetchXml } from "./fetchXmlBuilder";
import {
    IAggregateQuery,
    AggregateType,
    DateGrouping,
    LogicalOperator
} from "../types";

describe("fetchXmlBuilder - Aggregate Queries", () => {
    describe("buildAggregateFetchXml", () => {
        it("should build simple count aggregate", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "",
                        aggregateType: AggregateType.Count,
                        alias: "total_count"
                    }
                ],
                groupBy: []
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('aggregate="true"');
            expect(fetchXml).toContain('aggregate="count"');
            expect(fetchXml).toContain('alias="total_count"');
            expect(fetchXml).toContain('<entity name="brcicls_appointment">');
        });

        it("should build count with group by", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_appointmentid",
                        aggregateType: AggregateType.CountColumn,
                        alias: "appointment_count"
                    }
                ],
                groupBy: [
                    {
                        attribute: "statuscode",
                        alias: "status"
                    }
                ]
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('groupby="true"');
            expect(fetchXml).toContain('name="statuscode"');
            expect(fetchXml).toContain('alias="status"');
            expect(fetchXml).toContain('aggregate="countcolumn"');
        });

        it("should build sum aggregate", () => {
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

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('aggregate="sum"');
            expect(fetchXml).toContain('name="brcicls_totalcost"');
            expect(fetchXml).toContain('alias="total_revenue"');
        });

        it("should build average aggregate", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Avg,
                        alias: "avg_cost"
                    }
                ],
                groupBy: []
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('aggregate="avg"');
            expect(fetchXml).toContain('alias="avg_cost"');
        });

        it("should build min/max aggregates", () => {
            const query: IAggregateQuery = {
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
                    }
                ],
                groupBy: []
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('aggregate="min"');
            expect(fetchXml).toContain('alias="min_cost"');
            expect(fetchXml).toContain('aggregate="max"');
            expect(fetchXml).toContain('alias="max_cost"');
        });

        it("should build aggregate with date grouping", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "monthly_revenue"
                    }
                ],
                groupBy: [
                    {
                        attribute: "brcicls_appointmentdate",
                        alias: "month",
                        dateGrouping: DateGrouping.Month
                    }
                ]
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('dategrouping="month"');
            expect(fetchXml).toContain('groupby="true"');
            expect(fetchXml).toContain('alias="month"');
        });

        it("should build aggregate with multiple group by", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_appointmentid",
                        aggregateType: AggregateType.CountColumn,
                        alias: "count"
                    }
                ],
                groupBy: [
                    {
                        attribute: "brcicls_clientid",
                        alias: "client"
                    },
                    {
                        attribute: "statuscode",
                        alias: "status"
                    }
                ]
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('name="brcicls_clientid"');
            expect(fetchXml).toContain('alias="client"');
            expect(fetchXml).toContain('name="statuscode"');
            expect(fetchXml).toContain('alias="status"');
        });

        it("should build aggregate with distinct", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_clientid",
                        aggregateType: AggregateType.CountColumn,
                        alias: "unique_clients",
                        distinct: true
                    }
                ],
                groupBy: []
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('distinct="true"');
            expect(fetchXml).toContain('aggregate="countcolumn"');
        });

        it("should build aggregate with order by", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "total_revenue"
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
                ]
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('<order alias="total_revenue" descending="true"');
        });

        it("should build aggregate with top", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "revenue"
                    }
                ],
                groupBy: [
                    {
                        attribute: "brcicls_clientid",
                        alias: "client"
                    }
                ],
                top: 10
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('top="10"');
        });

        it("should build aggregate with filter", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_appointmentid",
                        aggregateType: AggregateType.CountColumn,
                        alias: "count"
                    }
                ],
                groupBy: [],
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

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('<filter');
            expect(fetchXml).toContain('attribute="statuscode"');
        });

        it("should build complex aggregate with multiple aggregates and groups", () => {
            const query: IAggregateQuery = {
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
                        attribute: "brcicls_clientid",
                        alias: "client"
                    },
                    {
                        attribute: "brcicls_appointmentdate",
                        alias: "month",
                        dateGrouping: DateGrouping.Month
                    }
                ],
                orderBy: [
                    {
                        alias: "total_revenue",
                        direction: "desc"
                    }
                ],
                top: 20
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('aggregate="countcolumn"');
            expect(fetchXml).toContain('aggregate="sum"');
            expect(fetchXml).toContain('aggregate="avg"');
            expect(fetchXml).toContain('dategrouping="month"');
            expect(fetchXml).toContain('top="20"');
        });

        it("should throw error when no aggregates or group by", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [],
                groupBy: []
            };

            expect(() => buildAggregateFetchXml(query)).toThrow(
                "Aggregate query must contain at least one aggregate or group-by expression"
            );
        });

        it("should build aggregate with year grouping", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_totalcost",
                        aggregateType: AggregateType.Sum,
                        alias: "yearly_revenue"
                    }
                ],
                groupBy: [
                    {
                        attribute: "brcicls_appointmentdate",
                        alias: "year",
                        dateGrouping: DateGrouping.Year
                    }
                ]
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('dategrouping="year"');
        });

        it("should build aggregate with quarter grouping", () => {
            const query: IAggregateQuery = {
                entityName: "brcicls_appointment",
                aggregates: [
                    {
                        attribute: "brcicls_appointmentid",
                        aggregateType: AggregateType.CountColumn,
                        alias: "quarterly_count"
                    }
                ],
                groupBy: [
                    {
                        attribute: "brcicls_appointmentdate",
                        alias: "quarter",
                        dateGrouping: DateGrouping.Quarter
                    }
                ]
            };

            const fetchXml = buildAggregateFetchXml(query);

            expect(fetchXml).toContain('dategrouping="quarter"');
        });
    });
});

// Made with Bob