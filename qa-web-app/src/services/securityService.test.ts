import {
    AttributeType,
    IEntityMetadata,
    ISecurityContext,
    PrivilegeDepth,
    PrivilegeType,
    RequirementLevel
} from "../types";
import {
    canReadAttribute,
    canReadEntity,
    getEntityPrivilegeDepth,
    hasAttributePrivilege,
    hasEntityPrivilege
} from "../utils/privilegeChecker";
import { SecurityService } from "./securityService";
import { dataverseService } from "./dataverseService";

jest.mock("./dataverseService", () => ({
    dataverseService: {
        initialize: jest.fn(),
        getUserSecurityContext: jest.fn()
    }
}));

const mockDataverseService = dataverseService as jest.Mocked<typeof dataverseService>;

describe("prompt 14 security context management", () => {
    const accountMetadata: IEntityMetadata = {
        logicalName: "account",
        displayName: "Account",
        primaryIdAttribute: "accountid",
        primaryNameAttribute: "name",
        attributes: [
            {
                logicalName: "name",
                displayName: "Name",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.None
            },
            {
                logicalName: "secretcode",
                displayName: "Secret Code",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: true,
                requiredLevel: RequirementLevel.None
            },
            {
                logicalName: "internalonly",
                displayName: "Internal Only",
                attributeType: AttributeType.String,
                isValidForRead: false,
                isSecured: false,
                requiredLevel: RequirementLevel.None
            }
        ],
        isCustomEntity: false,
        objectTypeCode: 1
    };

    const securityContext: ISecurityContext = {
        userId: "user-1",
        businessUnitId: "bu-1",
        roles: [
            {
                roleId: "role-1",
                roleName: "Account Reader",
                privileges: [
                    {
                        privilegeId: "priv-1",
                        privilegeName: "prvReadaccount",
                        privilegeType: PrivilegeType.Read,
                        depth: PrivilegeDepth.Deep
                    },
                    {
                        privilegeId: "priv-2",
                        privilegeName: "prvWriteaccount",
                        privilegeType: PrivilegeType.Write,
                        depth: PrivilegeDepth.Basic
                    }
                ]
            }
        ],
        fieldSecurityProfiles: [
            {
                profileId: "fsp-1",
                profileName: "Sensitive Fields",
                securedAttributes: ["secretcode"]
            }
        ],
        teamIds: ["team-1"],
        loadedAt: "2026-05-21T00:00:00.000Z",
        expiresAt: "2026-05-21T00:30:00.000Z"
    };

    beforeEach(() => {
        jest.clearAllMocks();
        mockDataverseService.getUserSecurityContext.mockResolvedValue(securityContext);
    });

    describe("privilegeChecker", () => {
        it("returns the strongest entity privilege depth", () => {
            expect(getEntityPrivilegeDepth("account", PrivilegeType.Read, securityContext)).toBe(PrivilegeDepth.Deep);
            expect(getEntityPrivilegeDepth("contact", PrivilegeType.Read, securityContext)).toBeNull();
        });

        it("checks entity privileges against requested minimum depth", () => {
            expect(hasEntityPrivilege("account", PrivilegeType.Read, PrivilegeDepth.Basic, securityContext)).toBe(true);
            expect(hasEntityPrivilege("account", PrivilegeType.Read, PrivilegeDepth.Global, securityContext)).toBe(false);
            expect(canReadEntity("account", securityContext)).toBe(true);
            expect(canReadEntity("contact", securityContext)).toBe(false);
        });

        it("checks attribute privileges including field security and readable metadata", () => {
            expect(hasAttributePrivilege("account", "name", securityContext, accountMetadata.attributes[0])).toBe(true);
            expect(hasAttributePrivilege("account", "secretcode", securityContext, accountMetadata.attributes[1])).toBe(true);
            expect(canReadAttribute("account", "internalonly", securityContext, accountMetadata)).toBe(false);
        });

        it("denies secured attributes not present in field security profiles", () => {
            const restrictedContext: ISecurityContext = {
                ...securityContext,
                fieldSecurityProfiles: []
            };

            expect(
                hasAttributePrivilege("account", "secretcode", restrictedContext, accountMetadata.attributes[1])
            ).toBe(false);
        });
    });

    describe("SecurityService", () => {
        it("loads and caches security context", async () => {
            const service = new SecurityService({ cacheTtlMs: 60000 });

            const first = await service.getSecurityContext();
            const second = await service.getSecurityContext();

            expect(first.userId).toBe("user-1");
            expect(second).toBe(first);
            expect(mockDataverseService.getUserSecurityContext).toHaveBeenCalledTimes(1);
        });

        it("refreshes security context on demand", async () => {
            const service = new SecurityService({ cacheTtlMs: 60000 });
            const refreshedContext: ISecurityContext = {
                ...securityContext,
                roles: [
                    ...securityContext.roles,
                    {
                        roleId: "role-2",
                        roleName: "Contact Reader",
                        privileges: [
                            {
                                privilegeId: "priv-3",
                                privilegeName: "prvReadcontact",
                                privilegeType: PrivilegeType.Read,
                                depth: PrivilegeDepth.Basic
                            }
                        ]
                    }
                ]
            };

            mockDataverseService.getUserSecurityContext
                .mockResolvedValueOnce(securityContext)
                .mockResolvedValueOnce(refreshedContext);

            const first = await service.getSecurityContext();
            const second = await service.refreshSecurityContext();

            expect(first.roles).toHaveLength(1);
            expect(second.roles).toHaveLength(2);
            expect(mockDataverseService.getUserSecurityContext).toHaveBeenCalledTimes(2);
        });

        it("filters entities and attributes using the active security context", async () => {
            const service = new SecurityService({ cacheTtlMs: 60000 });
            const entities: IEntityMetadata[] = [
                accountMetadata,
                {
                    ...accountMetadata,
                    logicalName: "contact",
                    displayName: "Contact"
                }
            ];

            const filteredEntities = await service.filterEntities(entities);
            const filteredAttributes = await service.filterAttributes(
                "account",
                accountMetadata.attributes,
                accountMetadata
            );

            expect(filteredEntities.map((entity) => entity.logicalName)).toEqual(["account"]);
            expect(filteredAttributes.map((attribute) => attribute.logicalName)).toEqual(["name", "secretcode"]);
        });

        it("exposes privilege helper methods", async () => {
            const service = new SecurityService({ cacheTtlMs: 60000 });

            await expect(service.canReadEntity("account")).resolves.toBe(true);
            await expect(service.canReadAttribute("account", "secretcode", accountMetadata)).resolves.toBe(true);
            await expect(service.hasEntityPrivilege("account", PrivilegeType.Read, PrivilegeDepth.Basic)).resolves.toBe(true);
            await expect(service.getEntityPrivilegeDepth("account", PrivilegeType.Read)).resolves.toBe(PrivilegeDepth.Deep);
        });
    });
});

// Made with Bob