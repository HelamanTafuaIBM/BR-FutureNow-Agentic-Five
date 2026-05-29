/**
 * LinkEntityBuilder Component
 * Manages link-entities (related entity queries) with support for nested relationships.
 */

import * as React from "react";
import {
    DefaultButton,
    Dropdown,
    IconButton,
    IDropdownOption,
    Label,
    Stack,
    Text,
    Toggle,
    TooltipHost,
    Icon
} from "@fluentui/react";

import {
    ILinkEntity,
    IRelationshipMetadata,
    LinkType,
    buildRelationshipPath
} from "../../types/relationships";
import { IAttributeMetadata, IQueryGroup, LogicalOperator } from "../../types";
import { ConditionGroup } from "../ConditionGroup";

export interface ILinkEntityBuilderProps {
    /**
     * The link-entity configuration.
     */
    linkEntity: ILinkEntity;
    
    /**
     * Available attributes for the related entity.
     */
    relatedEntityAttributes: IAttributeMetadata[];
    
    /**
     * Available relationships for adding nested link-entities.
     */
    availableRelationships: IRelationshipMetadata[];
    
    /**
     * Callback when link-entity is updated.
     */
    onUpdate: (linkEntity: ILinkEntity) => void;
    
    /**
     * Callback when link-entity is removed.
     */
    onRemove: () => void;
    
    /**
     * Callback to add a nested link-entity.
     */
    onAddNestedLink?: (parentLinkId: string, relationship: IRelationshipMetadata) => void;
    
    /**
     * Whether the builder is disabled.
     */
    disabled?: boolean;
    
    /**
     * Maximum allowed depth.
     */
    maxDepth?: number;
    
    /**
     * Parent relationship path for display.
     */
    parentPath?: string;
}

/**
 * Component for building and managing link-entity configurations.
 */
export const LinkEntityBuilder: React.FC<ILinkEntityBuilderProps> = ({
    linkEntity,
    relatedEntityAttributes,
    availableRelationships,
    onUpdate,
    onRemove,
    onAddNestedLink,
    disabled = false,
    maxDepth = 3,
    parentPath = ""
}) => {
    const [isExpanded, setIsExpanded] = React.useState<boolean>(true);

    const currentPath = buildRelationshipPath(linkEntity, parentPath);
    const canAddNestedLink = linkEntity.depth < maxDepth && onAddNestedLink;

    // Handle link type change (inner/outer join)
    const handleLinkTypeChange = React.useCallback(
        (_event: React.MouseEvent<HTMLElement>, checked?: boolean) => {
            const newLinkType = checked ? LinkType.Outer : LinkType.Inner;
            onUpdate({
                ...linkEntity,
                linkType: newLinkType
            });
        },
        [linkEntity, onUpdate]
    );

    // Handle attribute selection
    const handleAttributeChange = React.useCallback(
        (_event: React.FormEvent<HTMLDivElement>, option?: IDropdownOption, index?: number) => {
            if (option) {
                const newAttributes = [...linkEntity.attributes];
                if (option.selected) {
                    newAttributes.push(option.key as string);
                } else {
                    const idx = newAttributes.indexOf(option.key as string);
                    if (idx > -1) {
                        newAttributes.splice(idx, 1);
                    }
                }
                onUpdate({
                    ...linkEntity,
                    attributes: newAttributes
                });
            }
        },
        [linkEntity, onUpdate]
    );

    // Handle filter updates
    const handleFilterUpdate = React.useCallback(
        (newFilter: IQueryGroup) => {
            onUpdate({
                ...linkEntity,
                filter: newFilter
            });
        },
        [linkEntity, onUpdate]
    );

    // Build attribute options
    const attributeOptions = React.useMemo<IDropdownOption[]>(() => {
        return relatedEntityAttributes.map(attr => ({
            key: attr.logicalName,
            text: attr.displayName,
            title: `${attr.displayName} (${attr.logicalName})`,
            data: attr
        }));
    }, [relatedEntityAttributes]);

    const toggleExpanded = React.useCallback(() => {
        setIsExpanded(prev => !prev);
    }, []);

    const linkTypeDescription = linkEntity.linkType === LinkType.Inner
        ? "Inner Join: Only records with matching related records"
        : "Left Outer Join: All primary records, even without related records";

    return (
        <Stack
            tokens={{ childrenGap: 12, padding: 12 }}
            styles={{
                root: {
                    border: "2px solid #0078d4",
                    borderRadius: 6,
                    background: "#f3f2f1",
                    marginLeft: linkEntity.depth * 20
                }
            }}
        >
            {/* Header */}
            <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
                <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                    <IconButton
                        iconProps={{ iconName: isExpanded ? "ChevronDown" : "ChevronRight" }}
                        title={isExpanded ? "Collapse" : "Expand"}
                        ariaLabel={isExpanded ? "Collapse link-entity" : "Expand link-entity"}
                        onClick={toggleExpanded}
                    />
                    <Stack tokens={{ childrenGap: 2 }}>
                        <Text variant="mediumPlus" styles={{ root: { fontWeight: 600 } }}>
                            🔗 {linkEntity.displayName}
                        </Text>
                        <Text variant="small" styles={{ root: { color: "rgb(96, 94, 92)" } }}>
                            {currentPath}
                        </Text>
                    </Stack>
                </Stack>

                <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                    <TooltipHost content={linkTypeDescription}>
                        <Toggle
                            inlineLabel={true}
                            label="Join Type"
                            onText="Outer"
                            offText="Inner"
                            checked={linkEntity.linkType === LinkType.Outer}
                            onChange={handleLinkTypeChange}
                            disabled={disabled}
                        />
                    </TooltipHost>
                    <IconButton
                        iconProps={{ iconName: "Delete" }}
                        title="Remove related entity"
                        ariaLabel="Remove link-entity"
                        onClick={onRemove}
                        disabled={disabled}
                    />
                </Stack>
            </Stack>

            {isExpanded && (
                <>
                    {/* Relationship Info */}
                    <Stack
                        tokens={{ childrenGap: 4, padding: 8 }}
                        styles={{
                            root: {
                                background: "#ffffff",
                                borderRadius: 4,
                                border: "1px solid #edebe9"
                            }
                        }}
                    >
                        <Text variant="small" styles={{ root: { fontWeight: 600 } }}>
                            Relationship Details
                        </Text>
                        <Text variant="small">
                            <strong>Type:</strong> {linkEntity.relationship.relationshipType}
                        </Text>
                        <Text variant="small">
                            <strong>Join:</strong> {linkEntity.from} → {linkEntity.to}
                        </Text>
                        <Text variant="small">
                            <strong>Alias:</strong> {linkEntity.alias}
                        </Text>
                    </Stack>

                    {/* Attribute Selection */}
                    <Stack tokens={{ childrenGap: 4 }}>
                        <Label>Select Attributes to Retrieve</Label>
                        <Dropdown
                            placeholder="Select attributes..."
                            multiSelect
                            options={attributeOptions}
                            selectedKeys={linkEntity.attributes}
                            onChange={handleAttributeChange}
                            disabled={disabled}
                            styles={{ dropdown: { maxWidth: 400 } }}
                        />
                        {linkEntity.attributes.length === 0 && (
                            <Text variant="small" styles={{ root: { fontStyle: "italic", color: "rgb(96, 94, 92)" } }}>
                                No attributes selected. All attributes will be retrieved.
                            </Text>
                        )}
                    </Stack>

                    {/* Filter Conditions */}
                    {linkEntity.filter && (
                        <Stack tokens={{ childrenGap: 4 }}>
                            <Label>Filter Conditions on Related Entity</Label>
                            <ConditionGroup
                                group={linkEntity.filter}
                                attributes={relatedEntityAttributes}
                                isRoot={true}
                                onAddCondition={(groupId) => {
                                    // Handle add condition
                                    console.log("Add condition to group:", groupId);
                                }}
                                onAddGroup={(groupId) => {
                                    // Handle add group
                                    console.log("Add group to:", groupId);
                                }}
                                onRemoveGroup={(groupId) => {
                                    // Handle remove group
                                    console.log("Remove group:", groupId);
                                }}
                                onToggleOperator={(groupId) => {
                                    // Handle toggle operator
                                    console.log("Toggle operator for group:", groupId);
                                }}
                                onConditionChange={(groupId, conditionId, updates) => {
                                    // Handle condition change
                                    console.log("Condition change:", groupId, conditionId, updates);
                                }}
                                onConditionRemove={(groupId, conditionId) => {
                                    // Handle condition remove
                                    console.log("Remove condition:", groupId, conditionId);
                                }}
                            />
                        </Stack>
                    )}

                    {/* Nested Link-Entities */}
                    {linkEntity.linkEntities && linkEntity.linkEntities.length > 0 && (
                        <Stack tokens={{ childrenGap: 8 }}>
                            <Label>Nested Related Entities</Label>
                            {linkEntity.linkEntities.map((nestedLink) => (
                                <LinkEntityBuilder
                                    key={nestedLink.id}
                                    linkEntity={nestedLink}
                                    relatedEntityAttributes={[]} // Would need to load these
                                    availableRelationships={[]} // Would need to load these
                                    onUpdate={(updated) => {
                                        const newNestedLinks = linkEntity.linkEntities?.map(link =>
                                            link.id === updated.id ? updated : link
                                        ) || [];
                                        onUpdate({
                                            ...linkEntity,
                                            linkEntities: newNestedLinks
                                        });
                                    }}
                                    onRemove={() => {
                                        const newNestedLinks = linkEntity.linkEntities?.filter(
                                            link => link.id !== nestedLink.id
                                        ) || [];
                                        onUpdate({
                                            ...linkEntity,
                                            linkEntities: newNestedLinks
                                        });
                                    }}
                                    disabled={disabled}
                                    maxDepth={maxDepth}
                                    parentPath={currentPath}
                                />
                            ))}
                        </Stack>
                    )}

                    {/* Add Nested Link Button */}
                    {canAddNestedLink && availableRelationships.length > 0 && (
                        <Stack tokens={{ childrenGap: 4 }}>
                            <DefaultButton
                                text="Add Nested Related Entity"
                                iconProps={{ iconName: "Add" }}
                                disabled={disabled}
                                onClick={() => {
                                    // This would open a selector for nested relationships
                                    console.log("Add nested link to:", linkEntity.id);
                                }}
                            />
                            {linkEntity.depth >= maxDepth - 1 && (
                                <Text variant="small" styles={{ root: { color: "rgb(237, 125, 49)" } }}>
                                    <Icon iconName="Warning" styles={{ root: { marginRight: 4 } }} />
                                    Approaching maximum nesting depth ({maxDepth})
                                </Text>
                            )}
                        </Stack>
                    )}

                    {linkEntity.depth >= maxDepth && (
                        <Text variant="small" styles={{ root: { color: "rgb(164, 38, 44)" } }}>
                            <Icon iconName="ErrorBadge" styles={{ root: { marginRight: 4 } }} />
                            Maximum nesting depth reached. Cannot add more nested relationships.
                        </Text>
                    )}
                </>
            )}
        </Stack>
    );
};

// Made with Bob