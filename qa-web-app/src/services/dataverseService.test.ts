import { ConditionOperator, IQueryDefinition, LogicalOperator } from "../types";
import { buildFetchXml, validateFetchXml } from "./fetchXmlBuilder";
import { DataverseService } from "./dataverseService";
import { filterAttributesBySecurity, filterEntitiesByPrivilege } from "./securityFilter";

describe("Prompt 4 service helpers", () => {
    it("builds valid FetchXML from a query definition", () => {
        const query: IQueryDefinition = {
            entityName: "account",
            columns: ["name", "accountnumber"],
            filter: {
                id: "root",
                operator: LogicalOperator.And,
                conditions: [
                    {
                        id: "condition-1",
                        entityName: "account",
                        attributeName: "name",
                        operator: ConditionOperator.Equal,
                        value: "Contoso"
                    }
                ]
            }
        };

        const fetchXml = buildFetchXml(query);

        expect(validateFetchXml(fetchXml)).toBe(true);
        expect(fetchXml).toContain("<entity name=\"account\">");
        expect(fetchXml).toContain("<condition attribute=\"name\" operator=\"eq\" value=\"Contoso\" />");
    });

    it("filters entities and secured attributes using security helpers", () => {
        const securityContext = {
            userId: "user-1",
            businessUnitId: "bu-1",
            roles: [
                {
                    roleId: "role-1",
                    roleName: "Reader",
                    privileges: [
                        {
                            privilegeId: "read-account",
                            privilegeName: "account",
                            privilegeType: "Read",
                            depth: "Global"
                        }
                    ]
                }
            ],
            fieldSecurityProfiles: [
                {
                    profileId: "fsp-1",
                    profileName: "Sensitive Fields",
                    securedAttributes: ["telephone1"]
                }
            ]
        } as any;

        const entities = [
            {
                logicalName: "account",
                displayName: "Account",
                primaryIdAttribute: "accountid",
                primaryNameAttribute: "name",
                attributes: [],
                isCustomEntity: false,
                objectTypeCode: 1
            },
            {
                logicalName: "contact",
                displayName: "Contact",
                primaryIdAttribute: "contactid",
                primaryNameAttribute: "fullname",
                attributes: [],
                isCustomEntity: false,
                objectTypeCode: 2
            }
        ];

        const attributes = [
            {
                logicalName: "name",
                displayName: "Name",
                attributeType: "String",
                isValidForRead: true,
                isSecured: false,
                requiredLevel: "None"
            },
            {
                logicalName: "telephone1",
                displayName: "Telephone",
                attributeType: "String",
                isValidForRead: true,
                isSecured: true,
                requiredLevel: "None"
            },
            {
                logicalName: "emailaddress1",
                displayName: "Email",
                attributeType: "String",
                isValidForRead: true,
                isSecured: true,
                requiredLevel: "None"
            }
        ] as any;

        expect(filterEntitiesByPrivilege(entities as any, securityContext)).toHaveLength(1);
        expect(filterAttributesBySecurity(attributes, securityContext)).toHaveLength(2);
    });

    it("parses Dataverse responses into plain records", () => {
        const service = new DataverseService();
        const parsed = service.parseFetchXmlResponse([
            {
                accountid: "1",
                name: "Contoso",
                createdon: "2026-05-21T10:00:00Z"
            } as any
        ]);

        expect(parsed[0].name).toBe("Contoso");
        expect(parsed[0].createdon).toBe("2026-05-21T10:00:00.000Z");
    });
});

// Made with Bob
