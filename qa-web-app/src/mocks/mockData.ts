import {
    AttributeType,
    ConditionOperator,
    IEntityMetadata,
    IFieldSecurityProfile,
    IPrivilege,
    IQueryDefinition,
    ISecurityContext,
    ISecurityRole,
    LogicalOperator,
    PrivilegeDepth,
    PrivilegeType,
    RequirementLevel
} from "../types";

// Import generated sample data (Dataverse-compliant with GUIDs and proper lookups)
import clientsData from "./sampleData/clients.json";
import prosData from "./sampleData/pros.json";
import appointmentsData from "./sampleData/appointments.json";
import workordersData from "./sampleData/workorders.json";
import paymentsData from "./sampleData/payments.json";

const requirementFromBoolean = (required: boolean): RequirementLevel =>
    required ? RequirementLevel.ApplicationRequired : RequirementLevel.None;

const createPrivilege = (entityName: string, depth: PrivilegeDepth = PrivilegeDepth.Global): IPrivilege => ({
    privilegeId: `${entityName}-read`,
    privilegeName: entityName,
    privilegeType: PrivilegeType.Read,
    depth
});

const createRole = (roleId: string, roleName: string, entities: string[]): ISecurityRole => ({
    roleId,
    roleName,
    privileges: entities.map((entityName) => createPrivilege(entityName))
});

const fieldSecurityProfiles: IFieldSecurityProfile[] = [
    {
        profileId: "fsp-finance",
        profileName: "Finance Sensitive Fields",
        securedAttributes: ["brcicls_actualprice", "brcicls_amountpaid", "brcicls_balance"]
    }
];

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
                logicalName: "brcicls_actualprice",
                displayName: "Actual Price",
                attributeType: AttributeType.Money,
                isValidForRead: true,
                isSecured: true,
                requiredLevel: requirementFromBoolean(false)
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
        logicalName: "pros",
        displayName: "Pros",
        primaryIdAttribute: "proid",
        primaryNameAttribute: "EmailAddress",
        isCustomEntity: true,
        objectTypeCode: 10003,
        attributes: [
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
                logicalName: "brcicls_phonenumber",
                displayName: "Phone Number",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(false),
                maxLength: 40
            },
            {
                logicalName: "brcicls_rating",
                displayName: "Rating",
                attributeType: AttributeType.Picklist,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(false),
                options: [
                    { value: 1, label: "Bronze" },
                    { value: 2, label: "Silver" },
                    { value: 3, label: "Gold" }
                ]
            }
        ]
    },
    {
        logicalName: "workorders",
        displayName: "Work Orders",
        primaryIdAttribute: "workorderid",
        primaryNameAttribute: "brcicls_serviceappointment",
        isCustomEntity: true,
        objectTypeCode: 10004,
        attributes: [
            {
                logicalName: "brcicls_serviceappointment",
                displayName: "Service Appointment",
                attributeType: AttributeType.Lookup,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(false),
                targets: ["appointments"]
            },
            {
                logicalName: "brcicls_offeredservice",
                displayName: "Offered Service",
                attributeType: AttributeType.Lookup,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(false),
                targets: ["proservices"]
            },
            {
                logicalName: "brcicls_areacovered",
                displayName: "Area Covered",
                attributeType: AttributeType.Integer,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: requirementFromBoolean(false)
            },
            {
                logicalName: "brcicls_amountdue",
                displayName: "Amount Due",
                attributeType: AttributeType.Money,
                isValidForRead: true,
                isSecured: true,
                requiredLevel: requirementFromBoolean(false)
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
                isSecured: true,
                requiredLevel: requirementFromBoolean(true)
            },
            {
                logicalName: "brcicls_balance",
                displayName: "Balance",
                attributeType: AttributeType.Money,
                isValidForRead: true,
                isSecured: true,
                requiredLevel: requirementFromBoolean(false)
            }
        ]
    }
];

export const mockSecurityContext: ISecurityContext = {
    userId: "user-dev-001",
    businessUnitId: "business-unit-dev",
    roles: [
        createRole("role-admin", "Operations Admin", [
            "clients",
            "appointments",
            "pros",
            "workorders",
            "payments"
        ]),
        createRole("role-field", "Field Coordinator", [
            "clients",
            "appointments",
            "pros",
            "workorders"
        ])
    ],
    fieldSecurityProfiles
};

export const mockResultsByEntity: Record<string, Record<string, unknown>[]> = {
    clients: clientsData as Record<string, unknown>[],
    pros: prosData as Record<string, unknown>[],
    appointments: appointmentsData as Record<string, unknown>[],
    workorders: workordersData as Record<string, unknown>[],
    payments: paymentsData as Record<string, unknown>[]
};

// Legacy inline data kept for reference (now replaced by Dataverse-compliant JSON imports above)
export const _legacyMockData = {
    _legacy_clients: [
        {
            clientid: "client-001",
            brcicls_fname: "Maya",
            brcicls_lname: "Hernandez",
            brcicls_fullname: "Maya Hernandez",
            EmailAddress: "maya.hernandez@example.com",
            brcicls_city: "Austin"
        },
        {
            clientid: "client-002",
            brcicls_fname: "Ethan",
            brcicls_lname: "Brooks",
            brcicls_fullname: "Ethan Brooks",
            EmailAddress: "ethan.brooks@example.com",
            brcicls_city: "Dallas"
        }
    ],
    appointments: [
        {
            appointmentid: "appt-001",
            brcicls_serviceid: "SRV-1001",
            brcicls_client: "client-001",
            brcicls_dateofservice: "2026-05-20T14:30:00.000Z",
            brcicls_actualprice: 145.75,
            brcicls_paymentstatus: "Pending"
        },
        {
            appointmentid: "appt-002",
            brcicls_serviceid: "SRV-1002",
            brcicls_client: "client-002",
            brcicls_dateofservice: "2026-05-22T09:00:00.000Z",
            brcicls_actualprice: 210.5,
            brcicls_paymentstatus: "Paid"
        }
    ],
    pros: [
        {
            proid: "pro-001",
            EmailAddress: "green.team@example.com",
            brcicls_phonenumber: "555-0101",
            brcicls_rating: "Gold"
        }
    ],
    workorders: [
        {
            workorderid: "wo-001",
            brcicls_serviceappointment: "appt-001",
            brcicls_offeredservice: "Lawn Mowing",
            brcicls_areacovered: 4500,
            brcicls_amountdue: 145.75
        }
    ],
    payments: [
        {
            paymentid: "pay-001",
            brcicls_name: "Payment SRV-1001",
            brcicls_amountpaid: 145.75,
            brcicls_balance: 0
        }
    ]
};

export const mockQueryDefinition: IQueryDefinition = {
    entityName: "appointments",
    columns: ["brcicls_serviceid", "brcicls_dateofservice", "brcicls_paymentstatus"],
    filter: {
        id: "mock-root",
        operator: LogicalOperator.And,
        conditions: [
            {
                id: "mock-condition-1",
                entityName: "appointments",
                attributeName: "brcicls_paymentstatus",
                operator: ConditionOperator.Equal,
                value: "Pending"
            }
        ],
        groups: []
    }
};

export const mockScenarioFlags = {
    mcpDelayMs: 250,
    dataverseDelayMs: 150,
    forceMcpError: false,
    forceDataverseError: false
};

// Made with Bob