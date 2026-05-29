/**
 * Tests for FetchXML Builder - Link-Entity Support
 */

import { buildFetchXml } from "./fetchXmlBuilder";
import { IQueryDefinition, LogicalOperator, ConditionOperator } from "../types";
import { ILinkEntity, LinkType, RelationshipType } from "../types/relationships";

describe("FetchXML Builder - Link-Entity Support", () => {
    const createBasicQuery = (): IQueryDefinition => ({
        entityName: "brcicls_appointment",
        columns: ["brcicls_appointmentdate", "brcicls_status"],
        filter: {
            id: "root",
            operator: LogicalOperator.And,
            conditions: [],
            groups: []
        }
    });

    const createBasicLinkEntity = (): ILinkEntity => ({
        id: "link1",
        name: "brcicls_client",
        from: "brcicls_clientid",
        to: "brcicls_clientid",
        linkType: LinkType.Inner,
        alias: "client",
        relationship: {
            relationshipName: "brcicls_appointment_client",
            relatedEntity: "brcicls_client",
            relatedEntityDisplayName: "Client",
            relationshipType: RelationshipType.ManyToOne,
            referencingAttribute: "brcicls_clientid",
            referencingEntity: "brcicls_appointment",
            referencedAttribute: "brcicls_clientid",
            referencedEntity: "brcicls_client",
            isCustomRelationship: true,
            isValidForRead: true
        },
        attributes: ["brcicls_fname", "brcicls_lname"],
        depth: 0,
        displayName: "Client"
    });

    describe("Basic Link-Entity Generation", () => {
        it("should generate FetchXML with a single link-entity", () => {
            const query = createBasicQuery();
            query.linkEntities = [createBasicLinkEntity()];

            const fetchXml = buildFetchXml(query);

            expect(fetchXml).toContain('<link-entity');
            expect(fetchXml).toContain('name="brcicls_client"');
            expect(fetchXml).toContain('from="brcicls_clientid"');
            expect(fetchXml).toContain('to="brcicls_clientid"');
            expect(fetchXml).toContain('link-type="inner"');
            expect(fetchXml).toContain('alias="client"');
            expect(fetchXml).toContain('</link-entity>');
        });

        it("should include link-entity attributes", () => {
            const query = createBasicQuery();
            query.linkEntities = [createBasicLinkEntity()];

            const fetchXml = buildFetchXml(query);

            expect(fetchXml).toContain('attribute name="brcicls_fname"');
            expect(fetchXml).toContain('attribute name="brcicls_lname"');
        });

        it("should support outer join link-type", () => {
            const query = createBasicQuery();
            const linkEntity = createBasicLinkEntity();
            linkEntity.linkType = LinkType.Outer;
            query.linkEntities = [linkEntity];

            const fetchXml = buildFetchXml(query);

            expect(fetchXml).toContain('link-type="outer"');
        });

        it("should handle link-entity with no attributes", () => {
            const query = createBasicQuery();
            const linkEntity = createBasicLinkEntity();
            linkEntity.attributes = [];
            query.linkEntities = [linkEntity];

            const fetchXml = buildFetchXml(query);

            expect(fetchXml).toContain('<link-entity');
            expect(fetchXml).toContain('</link-entity>');
            // Should not have attribute elements inside link-entity
            const linkEntitySection = fetchXml.substring(
                fetchXml.indexOf('<link-entity'),
                fetchXml.indexOf('</link-entity>')
            );
            expect(linkEntitySection).not.toContain('<attribute');
        });
    });

    describe("Link-Entity with Filters", () => {
        it("should include filter conditions on link-entity", () => {
            const query = createBasicQuery();
            const linkEntity = createBasicLinkEntity();
            linkEntity.filter = {
                id: "filter1",
                operator: LogicalOperator.And,
                conditions: [
                    {
                        id: "cond1",
                        entityName: "brcicls_client",
                        attributeName: "brcicls_city",
                        operator: ConditionOperator.Equal,
                        value: "Dallas"
                    }
                ],
                groups: []
            };
            query.linkEntities = [linkEntity];

            const fetchXml = buildFetchXml(query);

            expect(fetchXml).toContain('<filter type="and">');
            expect(fetchXml).toContain('attribute="brcicls_city"');
            expect(fetchXml).toContain('operator="eq"');
            expect(fetchXml).toContain('value="Dallas"');
        });

        it("should support OR filters on link-entity", () => {
            const query = createBasicQuery();
            const linkEntity = createBasicLinkEntity();
            linkEntity.filter = {
                id: "filter1",
                operator: LogicalOperator.Or,
                conditions: [
                    {
                        id: "cond1",
                        entityName: "brcicls_client",
                        attributeName: "brcicls_city",
                        operator: ConditionOperator.Equal,
                        value: "Dallas"
                    },
                    {
                        id: "cond2",
                        entityName: "brcicls_client",
                        attributeName: "brcicls_city",
                        operator: ConditionOperator.Equal,
                        value: "Houston"
                    }
                ],
                groups: []
            };
            query.linkEntities = [linkEntity];

            const fetchXml = buildFetchXml(query);

            expect(fetchXml).toContain('<filter type="or">');
        });
    });

    describe("Multiple Link-Entities", () => {
        it("should generate FetchXML with multiple link-entities", () => {
            const query = createBasicQuery();
            
            const clientLink = createBasicLinkEntity();
            
            const proLink: ILinkEntity = {
                id: "link2",
                name: "brcicls_pro",
                from: "brcicls_proid",
                to: "brcicls_proid",
                linkType: LinkType.Inner,
                alias: "pro",
                relationship: {
                    relationshipName: "brcicls_appointment_pro",
                    relatedEntity: "brcicls_pro",
                    relatedEntityDisplayName: "Pro",
                    relationshipType: RelationshipType.ManyToOne,
                    referencingAttribute: "brcicls_proid",
                    referencingEntity: "brcicls_appointment",
                    referencedAttribute: "brcicls_proid",
                    referencedEntity: "brcicls_pro",
                    isCustomRelationship: true,
                    isValidForRead: true
                },
                attributes: ["brcicls_proname"],
                depth: 0,
                displayName: "Pro"
            };

            query.linkEntities = [clientLink, proLink];

            const fetchXml = buildFetchXml(query);

            expect(fetchXml).toContain('name="brcicls_client"');
            expect(fetchXml).toContain('name="brcicls_pro"');
            expect(fetchXml).toContain('alias="client"');
            expect(fetchXml).toContain('alias="pro"');
        });
    });

    describe("Nested Link-Entities", () => {
        it("should generate FetchXML with nested link-entities", () => {
            const query = createBasicQuery();
            
            const clientLink = createBasicLinkEntity();
            
            // Add nested link-entity (Client -> Address)
            const addressLink: ILinkEntity = {
                id: "link2",
                name: "brcicls_address",
                from: "brcicls_clientid",
                to: "brcicls_clientid",
                linkType: LinkType.Inner,
                alias: "address",
                relationship: {
                    relationshipName: "brcicls_client_address",
                    relatedEntity: "brcicls_address",
                    relatedEntityDisplayName: "Address",
                    relationshipType: RelationshipType.OneToMany,
                    referencingAttribute: "brcicls_clientid",
                    referencingEntity: "brcicls_address",
                    referencedAttribute: "brcicls_clientid",
                    referencedEntity: "brcicls_client",
                    isCustomRelationship: true,
                    isValidForRead: true
                },
                attributes: ["brcicls_street", "brcicls_city"],
                depth: 1,
                displayName: "Address"
            };

            clientLink.linkEntities = [addressLink];
            query.linkEntities = [clientLink];

            const fetchXml = buildFetchXml(query);

            expect(fetchXml).toContain('name="brcicls_client"');
            expect(fetchXml).toContain('name="brcicls_address"');
            expect(fetchXml).toContain('alias="address"');
            
            // Verify nesting structure
            const clientLinkStart = fetchXml.indexOf('name="brcicls_client"');
            const addressLinkStart = fetchXml.indexOf('name="brcicls_address"');
            const clientLinkEnd = fetchXml.lastIndexOf('</link-entity>');
            
            expect(addressLinkStart).toBeGreaterThan(clientLinkStart);
            expect(addressLinkStart).toBeLessThan(clientLinkEnd);
        });

        it("should support multi-level nested link-entities", () => {
            const query = createBasicQuery();
            
            const level1Link = createBasicLinkEntity();
            
            const level2Link: ILinkEntity = {
                id: "link2",
                name: "brcicls_address",
                from: "brcicls_clientid",
                to: "brcicls_clientid",
                linkType: LinkType.Inner,
                alias: "address",
                relationship: {
                    relationshipName: "brcicls_client_address",
                    relatedEntity: "brcicls_address",
                    relatedEntityDisplayName: "Address",
                    relationshipType: RelationshipType.OneToMany,
                    referencingAttribute: "brcicls_clientid",
                    referencingEntity: "brcicls_address",
                    referencedAttribute: "brcicls_clientid",
                    referencedEntity: "brcicls_client",
                    isCustomRelationship: true,
                    isValidForRead: true
                },
                attributes: ["brcicls_street"],
                depth: 1,
                displayName: "Address"
            };

            const level3Link: ILinkEntity = {
                id: "link3",
                name: "brcicls_city",
                from: "brcicls_cityid",
                to: "brcicls_cityid",
                linkType: LinkType.Inner,
                alias: "city",
                relationship: {
                    relationshipName: "brcicls_address_city",
                    relatedEntity: "brcicls_city",
                    relatedEntityDisplayName: "City",
                    relationshipType: RelationshipType.ManyToOne,
                    referencingAttribute: "brcicls_cityid",
                    referencingEntity: "brcicls_address",
                    referencedAttribute: "brcicls_cityid",
                    referencedEntity: "brcicls_city",
                    isCustomRelationship: true,
                    isValidForRead: true
                },
                attributes: ["brcicls_cityname"],
                depth: 2,
                displayName: "City"
            };

            level2Link.linkEntities = [level3Link];
            level1Link.linkEntities = [level2Link];
            query.linkEntities = [level1Link];

            const fetchXml = buildFetchXml(query);

            expect(fetchXml).toContain('name="brcicls_client"');
            expect(fetchXml).toContain('name="brcicls_address"');
            expect(fetchXml).toContain('name="brcicls_city"');
        });
    });

    describe("Complex Scenarios", () => {
        it("should generate complete FetchXML with primary entity filter and link-entity", () => {
            const query = createBasicQuery();
            query.filter = {
                id: "root",
                operator: LogicalOperator.And,
                conditions: [
                    {
                        id: "cond1",
                        entityName: "brcicls_appointment",
                        attributeName: "brcicls_status",
                        operator: ConditionOperator.Equal,
                        value: "Active"
                    }
                ],
                groups: []
            };

            const linkEntity = createBasicLinkEntity();
            linkEntity.filter = {
                id: "filter1",
                operator: LogicalOperator.And,
                conditions: [
                    {
                        id: "cond2",
                        entityName: "brcicls_client",
                        attributeName: "brcicls_city",
                        operator: ConditionOperator.Equal,
                        value: "Dallas"
                    }
                ],
                groups: []
            };

            query.linkEntities = [linkEntity];

            const fetchXml = buildFetchXml(query);

            // Should have both filters
            expect(fetchXml.match(/<filter/g)?.length).toBe(2);
            expect(fetchXml).toContain('attribute="brcicls_status"');
            expect(fetchXml).toContain('attribute="brcicls_city"');
        });
    });
});

// Made with Bob