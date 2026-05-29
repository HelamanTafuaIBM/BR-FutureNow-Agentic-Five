import {
    AttributeType,
    ConditionOperator,
    IEntityMetadata,
    IQueryDefinition,
    LogicalOperator,
    RequirementLevel
} from "./types";

const requirementFromBoolean = (required: boolean): RequirementLevel =>
    required ? RequirementLevel.ApplicationRequired : RequirementLevel.None;

export const mockEntities: IEntityMetadata[] = [
    {
        logicalName: "clients",
        displayName: "Clients",
        primaryIdAttribute: "clientid",
        primaryNameAttribute: "brcicls_fullname",
        isCustomEntity: true,
        objectTypeCode: 10001,
        attributes: [
            {
                logicalName: "brcicls_fname",
                displayName: "First Name",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(true),
                maxLength: 100
            },
            {
                logicalName: "brcicls_lname",
                displayName: "Last Name",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(true),
                maxLength: 100
            },
            {
                logicalName: "brcicls_fullname",
                displayName: "Full Name",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(false),
                maxLength: 200
            },
            {
                logicalName: "EmailAddress",
                displayName: "Email Address",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(true),
                maxLength: 150
            },
            {
                logicalName: "brcicls_city",
                displayName: "City",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(true),
                maxLength: 80
            }
        ]
    },
    {
        logicalName: "appointments",
        displayName: "Appointments",
        primaryIdAttribute: "appointmentid",
        primaryNameAttribute: "brcicls_serviceid",
        isCustomEntity: true,
        objectTypeCode: 10002,
        attributes: [
            {
                logicalName: "brcicls_serviceid",
                displayName: "Service Number",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(false),
                maxLength: 50
            },
            {
                logicalName: "brcicls_client",
                displayName: "Client",
                attributeType: AttributeType.Lookup,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(true),
                targets: ["clients"]
            },
            {
                logicalName: "brcicls_dateofservice",
                displayName: "Service Date",
                attributeType: AttributeType.DateTime,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(true)
            },
            {
                logicalName: "brcicls_paymentstatus",
                displayName: "Payment Status",
                attributeType: AttributeType.Picklist,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(false),
                options: [
                    { value: 1, label: "Pending" },
                    { value: 2, label: "Paid" },
                    { value: 3, label: "Overdue" }
                ]
            }
        ]
    },
    {
        logicalName: "payments",
        displayName: "Payments",
        primaryIdAttribute: "paymentid",
        primaryNameAttribute: "brcicls_name",
        isCustomEntity: true,
        objectTypeCode: 10005,
        attributes: [
            {
                logicalName: "brcicls_name",
                displayName: "Payment Name",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(true),
                maxLength: 100
            },
            {
                logicalName: "brcicls_amountpaid",
                displayName: "Amount Paid",
                attributeType: AttributeType.Money,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(false)
            },
            {
                logicalName: "brcicls_paymentdate",
                displayName: "Payment Date",
                attributeType: AttributeType.DateTime,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(false)
            }
        ]
    }
];

export const createDefaultQuery = (entity: IEntityMetadata): IQueryDefinition => ({
    entityName: entity.logicalName,
    columns: entity.attributes.slice(0, 4).map((attribute) => attribute.logicalName),
    distinct: false,
    top: 50,
    orderBy: [
        {
            attributeName: entity.primaryNameAttribute,
            direction: "asc"
        }
    ],
    filter: {
        id: "root-group",
        operator: LogicalOperator.And,
        conditions: [
            {
                id: "condition-1",
                entityName: entity.logicalName,
                attributeName: entity.attributes[0]?.logicalName ?? entity.primaryNameAttribute,
                operator: ConditionOperator.Equal,
                value: "Sample Value"
            }
        ],
        groups: []
    }
});

export const buildPreviewResults = (entity: IEntityMetadata): Record<string, unknown>[] => [
    entity.attributes.slice(0, 4).reduce<Record<string, unknown>>((record, attribute, index) => {
        record[attribute.logicalName] =
            attribute.attributeType === AttributeType.DateTime
                ? "2026-05-21T15:00:00Z"
                : `${attribute.displayName} Sample ${index + 1}`;
        return record;
    }, {})
];

export const architectureCards = [
    {
        title: "Standalone SPA",
        description: "React application hosted independently from Dynamics canvas and PCF lifecycle constraints.",
        bullets: [
            "Own routing and rendering lifecycle",
            "Responsive query-builder workspace",
            "Independent deployment cadence"
        ]
    },
    {
        title: "API Layer",
        description: "Thin backend facade for Dataverse authentication, metadata, query execution, and audit logging.",
        bullets: [
            "Centralized token handling",
            "Server-side query orchestration",
            "Safer integration boundaries"
        ]
    },
    {
        title: "Dataverse Backend",
        description: "Dataverse remains the system of record for metadata, records, and security-aware query execution.",
        bullets: [
            "Reuse FetchXML generation",
            "Preserve business data model",
            "Support future Dynamics embedding"
        ]
    }
];

// Made with Bob
