/**
 * Configurable mock security context for local testing.
 * Modify this file to test different security scenarios.
 */

import {
    ISecurityContext,
    ISecurityRole,
    IFieldSecurityProfile,
    IPrivilege,
    PrivilegeType,
    PrivilegeDepth
} from "../types";

/**
 * Configure which entities the mock user can access.
 * Set to true to grant read access, false to deny.
 */
export const mockUserEntityAccess = {
    clients: true,
    appointments: true,
    pros: true,
    workorders: true,
    payments: true  // Set to false to test restricted access
};

/**
 * Configure which fields are secured (require field security profile).
 */
export const mockSecuredFields = {
    // Financial fields
    brcicls_actualprice: true,
    brcicls_amountpaid: true,
    brcicls_balance: true,
    brcicls_amountdue: true
};

/**
 * Configure the mock user's security roles.
 * Add or remove roles to test different scenarios.
 */
export const mockSecurityRoles: ISecurityRole[] = [
    {
        roleId: "role-operations-admin",
        roleName: "Operations Admin",
        privileges: Object.entries(mockUserEntityAccess)
            .filter(([_, hasAccess]) => hasAccess)
            .map(([entityName]) => ({
                privilegeId: `${entityName}-read`,
                privilegeName: entityName,
                privilegeType: PrivilegeType.Read,
                depth: PrivilegeDepth.Global
            }))
    },
    {
        roleId: "role-field-coordinator",
        roleName: "Field Coordinator",
        privileges: [
            "clients",
            "appointments",
            "pros",
            "workorders"
        ]
            .filter(entityName => mockUserEntityAccess[entityName as keyof typeof mockUserEntityAccess])
            .map((entityName) => ({
                privilegeId: `${entityName}-read`,
                privilegeName: entityName,
                privilegeType: PrivilegeType.Read,
                depth: PrivilegeDepth.Global
            }))
    }
];

/**
 * Configure field security profiles.
 */
export const mockFieldSecurityProfiles: IFieldSecurityProfile[] = [
    {
        profileId: "fsp-finance",
        profileName: "Finance Sensitive Fields",
        securedAttributes: Object.entries(mockSecuredFields)
            .filter(([_, isSecured]) => isSecured)
            .map(([fieldName]) => fieldName)
    }
];

/**
 * Build the complete mock security context.
 */
export function getMockSecurityContext(): ISecurityContext {
    return {
        userId: "user-dev-001",
        businessUnitId: "business-unit-dev",
        roles: mockSecurityRoles,
        fieldSecurityProfiles: mockFieldSecurityProfiles,
        teamIds: [],
        loadedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString()
    };
}

/**
 * Quick presets for common testing scenarios.
 */
export const securityPresets = {
    /**
     * Full access to all entities and fields.
     */
    fullAccess: (): ISecurityContext => ({
        userId: "user-full-access",
        businessUnitId: "business-unit-dev",
        roles: [{
            roleId: "role-system-admin",
            roleName: "System Administrator",
            privileges: Object.keys(mockUserEntityAccess).map((entityName) => ({
                privilegeId: `${entityName}-all`,
                privilegeName: entityName,
                privilegeType: PrivilegeType.Read,
                depth: PrivilegeDepth.Global
            }))
        }],
        fieldSecurityProfiles: [],
        teamIds: []
    }),

    /**
     * Read-only access, no field security.
     */
    readOnly: (): ISecurityContext => ({
        userId: "user-read-only",
        businessUnitId: "business-unit-dev",
        roles: [{
            roleId: "role-reader",
            roleName: "Reader",
            privileges: Object.keys(mockUserEntityAccess).map((entityName) => ({
                privilegeId: `${entityName}-read`,
                privilegeName: entityName,
                privilegeType: PrivilegeType.Read,
                depth: PrivilegeDepth.Global
            }))
        }],
        fieldSecurityProfiles: [],
        teamIds: []
    }),

    /**
     * Limited access - only clients and appointments.
     */
    limitedAccess: (): ISecurityContext => ({
        userId: "user-limited",
        businessUnitId: "business-unit-dev",
        roles: [{
            roleId: "role-limited",
            roleName: "Limited User",
            privileges: [
                {
                    privilegeId: "clients-read",
                    privilegeName: "clients",
                    privilegeType: PrivilegeType.Read,
                    depth: PrivilegeDepth.Global
                },
                {
                    privilegeId: "appointments-read",
                    privilegeName: "appointments",
                    privilegeType: PrivilegeType.Read,
                    depth: PrivilegeDepth.Global
                }
            ]
        }],
        fieldSecurityProfiles: mockFieldSecurityProfiles,
        teamIds: []
    }),

    /**
     * No access - for testing error scenarios.
     */
    noAccess: (): ISecurityContext => ({
        userId: "user-no-access",
        businessUnitId: "business-unit-dev",
        roles: [{
            roleId: "role-none",
            roleName: "No Access",
            privileges: []
        }],
        fieldSecurityProfiles: [],
        teamIds: []
    })
};

// Made with Bob