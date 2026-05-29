/**
 * Tests for RelationshipService
 */

import { RelationshipService, RelationshipServiceError, resetRelationshipService } from "./relationshipService";
import { RelationshipType } from "../types/relationships";
import { PrivilegeType } from "../types";

// Mock PCF context
const createMockContext = () => {
    const mockWebApi = {
        retrieveMultipleRecords: jest.fn()
    };

    return {
        webAPI: mockWebApi
    } as any;
};

// Mock relationship data
const mockOneToManyRelationship = {
    SchemaName: "brcicls_client_appointments",
    ReferencedEntity: "brcicls_client",
    ReferencedAttribute: "brcicls_clientid",
    ReferencingEntity: "brcicls_appointment",
    ReferencingAttribute: "brcicls_clientid",
    IsCustomRelationship: true,
    IsValidForAdvancedFind: true
};

const mockManyToOneRelationship = {
    SchemaName: "brcicls_appointment_pro",
    ReferencedEntity: "brcicls_pro",
    ReferencedAttribute: "brcicls_proid",
    ReferencingEntity: "brcicls_appointment",
    ReferencingAttribute: "brcicls_proid",
    IsCustomRelationship: true,
    IsValidForAdvancedFind: true
};

const mockManyToManyRelationship = {
    SchemaName: "brcicls_client_pro_association",
    Entity1LogicalName: "brcicls_client",
    Entity2LogicalName: "brcicls_pro",
    IntersectEntityName: "brcicls_client_pro",
    IsCustomRelationship: true,
    IsValidForAdvancedFind: true
};

describe("RelationshipService", () => {
    let service: RelationshipService;
    let mockContext: any;

    beforeEach(() => {
        resetRelationshipService();
        service = new RelationshipService();
        mockContext = createMockContext();
        service.initialize(mockContext);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe("getEntityRelationships", () => {
        it("should load and cache relationships for an entity", async () => {
            mockContext.webAPI.retrieveMultipleRecords
                .mockResolvedValueOnce({
                    entities: [mockOneToManyRelationship]
                })
                .mockResolvedValueOnce({
                    entities: [mockManyToOneRelationship]
                })
                .mockResolvedValueOnce({
                    entities: []
                });

            const relationships = await service.getEntityRelationships("brcicls_client");

            expect(relationships).toHaveLength(2);
            expect(relationships[0].relationshipType).toBe(RelationshipType.OneToMany);
            expect(relationships[0].relatedEntity).toBe("brcicls_appointment");
            expect(relationships[1].relationshipType).toBe(RelationshipType.ManyToOne);
            expect(mockContext.webAPI.retrieveMultipleRecords).toHaveBeenCalledTimes(3);
        });

        it("should return cached relationships on subsequent calls", async () => {
            mockContext.webAPI.retrieveMultipleRecords
                .mockResolvedValueOnce({ entities: [mockOneToManyRelationship] })
                .mockResolvedValueOnce({ entities: [] })
                .mockResolvedValueOnce({ entities: [] });

            // First call - should hit API
            await service.getEntityRelationships("brcicls_client");
            
            // Second call - should use cache
            const relationships = await service.getEntityRelationships("brcicls_client");

            expect(relationships).toHaveLength(1);
            expect(mockContext.webAPI.retrieveMultipleRecords).toHaveBeenCalledTimes(3); // Only called once
        });

        it("should handle many-to-many relationships correctly", async () => {
            mockContext.webAPI.retrieveMultipleRecords
                .mockResolvedValueOnce({ entities: [] })
                .mockResolvedValueOnce({ entities: [] })
                .mockResolvedValueOnce({ entities: [mockManyToManyRelationship] });

            const relationships = await service.getEntityRelationships("brcicls_client");

            expect(relationships).toHaveLength(1);
            expect(relationships[0].relationshipType).toBe(RelationshipType.ManyToMany);
            expect(relationships[0].relatedEntity).toBe("brcicls_pro");
            expect(relationships[0].intersectEntity).toBe("brcicls_client_pro");
        });

        it("should throw error when not initialized", async () => {
            const uninitializedService = new RelationshipService();

            await expect(
                uninitializedService.getEntityRelationships("brcicls_client")
            ).rejects.toThrow(RelationshipServiceError);
        });

        it("should handle API errors gracefully", async () => {
            mockContext.webAPI.retrieveMultipleRecords.mockRejectedValue(
                new Error("API Error")
            );

            await expect(
                service.getEntityRelationships("brcicls_client")
            ).rejects.toThrow(RelationshipServiceError);
        });
    });

    describe("getRelationship", () => {
        it("should retrieve a specific relationship by name", async () => {
            mockContext.webAPI.retrieveMultipleRecords
                .mockResolvedValueOnce({ entities: [mockOneToManyRelationship] })
                .mockResolvedValueOnce({ entities: [mockManyToOneRelationship] })
                .mockResolvedValueOnce({ entities: [] });

            const relationship = await service.getRelationship(
                "brcicls_client",
                "brcicls_client_appointments"
            );

            expect(relationship).not.toBeNull();
            expect(relationship?.relationshipName).toBe("brcicls_client_appointments");
            expect(relationship?.relationshipType).toBe(RelationshipType.OneToMany);
        });

        it("should return null for non-existent relationship", async () => {
            mockContext.webAPI.retrieveMultipleRecords
                .mockResolvedValueOnce({ entities: [] })
                .mockResolvedValueOnce({ entities: [] })
                .mockResolvedValueOnce({ entities: [] });

            const relationship = await service.getRelationship(
                "brcicls_client",
                "non_existent_relationship"
            );

            expect(relationship).toBeNull();
        });
    });

    describe("filterRelationshipsByPrivilege", () => {
        it("should filter relationships based on user privileges", async () => {
            const relationships = [
                {
                    relationshipName: "rel1",
                    relatedEntity: "brcicls_appointment",
                    relatedEntityDisplayName: "Appointment",
                    relationshipType: RelationshipType.OneToMany,
                    referencingAttribute: "clientid",
                    referencingEntity: "brcicls_client",
                    referencedAttribute: "clientid",
                    referencedEntity: "brcicls_client",
                    isCustomRelationship: true,
                    isValidForRead: true
                },
                {
                    relationshipName: "rel2",
                    relatedEntity: "brcicls_workorder",
                    relatedEntityDisplayName: "Work Order",
                    relationshipType: RelationshipType.OneToMany,
                    referencingAttribute: "clientid",
                    referencingEntity: "brcicls_client",
                    referencedAttribute: "clientid",
                    referencedEntity: "brcicls_client",
                    isCustomRelationship: true,
                    isValidForRead: true
                }
            ];

            const userPrivileges = new Map<string, Set<PrivilegeType>>();
            userPrivileges.set("brcicls_appointment", new Set([PrivilegeType.Read]));
            // brcicls_workorder has no read privilege

            const filtered = await service.filterRelationshipsByPrivilege(
                relationships,
                userPrivileges
            );

            expect(filtered).toHaveLength(1);
            expect(filtered[0].relatedEntity).toBe("brcicls_appointment");
        });
    });

    describe("validateRelationship", () => {
        it("should validate a correct relationship", () => {
            const relationship = {
                relationshipName: "test_rel",
                relatedEntity: "brcicls_appointment",
                relatedEntityDisplayName: "Appointment",
                relationshipType: RelationshipType.OneToMany,
                referencingAttribute: "clientid",
                referencingEntity: "brcicls_client",
                referencedAttribute: "clientid",
                referencedEntity: "brcicls_client",
                isCustomRelationship: true,
                isValidForRead: true
            };

            const result = service.validateRelationship(relationship);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it("should detect missing required fields", () => {
            const relationship = {
                relationshipName: "",
                relatedEntity: "",
                relatedEntityDisplayName: "Test",
                relationshipType: RelationshipType.OneToMany,
                referencingAttribute: "",
                referencingEntity: "test",
                referencedAttribute: "",
                referencedEntity: "test",
                isCustomRelationship: true,
                isValidForRead: true
            };

            const result = service.validateRelationship(relationship);

            expect(result.isValid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
        });

        it("should require intersect entity for N:N relationships", () => {
            const relationship = {
                relationshipName: "test_rel",
                relatedEntity: "brcicls_pro",
                relatedEntityDisplayName: "Pro",
                relationshipType: RelationshipType.ManyToMany,
                referencingAttribute: "clientid",
                referencingEntity: "brcicls_client",
                referencedAttribute: "proid",
                referencedEntity: "brcicls_pro",
                isCustomRelationship: true,
                isValidForRead: true
                // Missing intersectEntity
            };

            const result = service.validateRelationship(relationship);

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain(
                "Many-to-Many relationships must specify an intersect entity."
            );
        });
    });

    describe("searchRelationships", () => {
        it("should search relationships by name", () => {
            const relationships = [
                {
                    relationshipName: "brcicls_client_appointments",
                    relatedEntity: "brcicls_appointment",
                    relatedEntityDisplayName: "Appointment",
                    relationshipType: RelationshipType.OneToMany,
                    referencingAttribute: "clientid",
                    referencingEntity: "brcicls_client",
                    referencedAttribute: "clientid",
                    referencedEntity: "brcicls_client",
                    isCustomRelationship: true,
                    isValidForRead: true
                },
                {
                    relationshipName: "brcicls_client_workorders",
                    relatedEntity: "brcicls_workorder",
                    relatedEntityDisplayName: "Work Order",
                    relationshipType: RelationshipType.OneToMany,
                    referencingAttribute: "clientid",
                    referencingEntity: "brcicls_client",
                    referencedAttribute: "clientid",
                    referencedEntity: "brcicls_client",
                    isCustomRelationship: true,
                    isValidForRead: true
                }
            ];

            const results = service.searchRelationships(relationships, "appointment");

            expect(results).toHaveLength(1);
            expect(results[0].relatedEntity).toBe("brcicls_appointment");
        });
    });

    describe("clearCache", () => {
        it("should clear cache for specific entity", async () => {
            mockContext.webAPI.retrieveMultipleRecords
                .mockResolvedValue({ entities: [mockOneToManyRelationship] })
                .mockResolvedValue({ entities: [] })
                .mockResolvedValue({ entities: [] });

            // Load relationships
            await service.getEntityRelationships("brcicls_client");
            
            // Clear cache
            service.clearCache("brcicls_client");
            
            // Should reload from API
            await service.getEntityRelationships("brcicls_client");

            expect(mockContext.webAPI.retrieveMultipleRecords).toHaveBeenCalledTimes(6); // 3 + 3
        });

        it("should clear all cache when no entity specified", async () => {
            mockContext.webAPI.retrieveMultipleRecords
                .mockResolvedValue({ entities: [] });

            await service.getEntityRelationships("brcicls_client");
            await service.getEntityRelationships("brcicls_appointment");
            
            service.clearCache();
            
            await service.getEntityRelationships("brcicls_client");

            // Should have made new API calls after cache clear
            expect(mockContext.webAPI.retrieveMultipleRecords).toHaveBeenCalled();
        });
    });
});

// Made with Bob