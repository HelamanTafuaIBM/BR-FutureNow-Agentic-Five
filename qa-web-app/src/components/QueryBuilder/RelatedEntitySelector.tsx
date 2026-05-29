/**
 * RelatedEntitySelector Component
 * Allows users to select and add related entities (link-entities) to their query.
 */

import * as React from "react";
import {
    DefaultButton,
    Dropdown,
    IDropdownOption,
    Label,
    SearchBox,
    Spinner,
    SpinnerSize,
    Stack,
    Text,
    TooltipHost,
    Icon
} from "@fluentui/react";

import {
    IRelationshipMetadata,
    RelationshipType
} from "../../types/relationships";

export interface IRelatedEntitySelectorProps {
    /**
     * Available relationships for the current entity.
     */
    relationships: IRelationshipMetadata[];
    
    /**
     * Currently selected relationship (if any).
     */
    selectedRelationship: string | null;
    
    /**
     * Callback when a relationship is selected.
     */
    onRelationshipSelect: (relationship: IRelationshipMetadata) => void;
    
    /**
     * Whether the selector is disabled.
     */
    disabled: boolean;
    
    /**
     * Whether relationships are currently loading.
     */
    loading?: boolean;
    
    /**
     * Error state if relationship loading failed.
     */
    error?: Error | null;
    
    /**
     * Callback to retry loading relationships.
     */
    onRetry?: () => void;
    
    /**
     * Current nesting depth (for display purposes).
     */
    depth?: number;
    
    /**
     * Maximum allowed depth.
     */
    maxDepth?: number;
}

const oneToManyHeaderKey = "1-n-header";
const manyToOneHeaderKey = "n-1-header";
const manyToManyHeaderKey = "n-n-header";

/**
 * Returns an icon for the relationship type.
 */
const getRelationshipIcon = (type: RelationshipType): string => {
    switch (type) {
        case RelationshipType.OneToMany:
            return "🔗"; // One to Many
        case RelationshipType.ManyToOne:
            return "🔙"; // Many to One
        case RelationshipType.ManyToMany:
            return "🔄"; // Many to Many
        default:
            return "📎";
    }
};

/**
 * Returns a tooltip description for the relationship type.
 */
const getRelationshipTypeDescription = (type: RelationshipType): string => {
    switch (type) {
        case RelationshipType.OneToMany:
            return "One-to-Many: Parent record has multiple child records";
        case RelationshipType.ManyToOne:
            return "Many-to-One: Multiple records reference a single parent";
        case RelationshipType.ManyToMany:
            return "Many-to-Many: Records can be related to multiple records on both sides";
        default:
            return "";
    }
};

/**
 * Component for selecting related entities to add to a query.
 */
export const RelatedEntitySelector: React.FC<IRelatedEntitySelectorProps> = ({
    relationships,
    selectedRelationship,
    onRelationshipSelect,
    disabled,
    loading = false,
    error = null,
    onRetry,
    depth = 0,
    maxDepth = 3
}) => {
    const [searchText, setSearchText] = React.useState<string>("");

    // Filter relationships based on search text
    const filteredRelationships = React.useMemo(() => {
        const normalizedSearch = searchText.trim().toLowerCase();

        if (!normalizedSearch) {
            return relationships;
        }

        return relationships.filter((rel) => {
            return (
                rel.relatedEntityDisplayName.toLowerCase().includes(normalizedSearch) ||
                rel.relatedEntity.toLowerCase().includes(normalizedSearch) ||
                rel.relationshipName.toLowerCase().includes(normalizedSearch)
            );
        });
    }, [relationships, searchText]);

    // Build dropdown options grouped by relationship type
    const options = React.useMemo<IDropdownOption[]>(() => {
        const oneToMany = filteredRelationships.filter(r => r.relationshipType === RelationshipType.OneToMany);
        const manyToOne = filteredRelationships.filter(r => r.relationshipType === RelationshipType.ManyToOne);
        const manyToMany = filteredRelationships.filter(r => r.relationshipType === RelationshipType.ManyToMany);

        const buildRelationshipOptions = (
            groupRelationships: IRelationshipMetadata[]
        ): IDropdownOption[] =>
            groupRelationships.map((rel) => ({
                key: rel.relationshipName,
                text: `${getRelationshipIcon(rel.relationshipType)} ${rel.relatedEntityDisplayName}`,
                data: rel,
                title: `${rel.relatedEntityDisplayName} (${rel.relatedEntity})\n${getRelationshipTypeDescription(rel.relationshipType)}`
            }));

        const nextOptions: IDropdownOption[] = [];

        if (oneToMany.length > 0) {
            nextOptions.push({
                key: oneToManyHeaderKey,
                text: `One-to-Many (${oneToMany.length})`,
                itemType: 2 // Header
            });
            nextOptions.push(...buildRelationshipOptions(oneToMany));
        }

        if (manyToOne.length > 0) {
            nextOptions.push({
                key: manyToOneHeaderKey,
                text: `Many-to-One (${manyToOne.length})`,
                itemType: 2 // Header
            });
            nextOptions.push(...buildRelationshipOptions(manyToOne));
        }

        if (manyToMany.length > 0) {
            nextOptions.push({
                key: manyToManyHeaderKey,
                text: `Many-to-Many (${manyToMany.length})`,
                itemType: 2 // Header
            });
            nextOptions.push(...buildRelationshipOptions(manyToMany));
        }

        return nextOptions;
    }, [filteredRelationships]);

    const handleRelationshipChange = React.useCallback(
        (_event: React.FormEvent<HTMLDivElement>, option?: IDropdownOption) => {
            if (option && option.data) {
                onRelationshipSelect(option.data as IRelationshipMetadata);
            }
        },
        [onRelationshipSelect]
    );

    const handleSearchChange = React.useCallback(
        (_event?: React.ChangeEvent<HTMLInputElement>, newValue?: string) => {
            setSearchText(newValue || "");
        },
        []
    );

    const handleSearchClear = React.useCallback(() => {
        setSearchText("");
    }, []);

    // Check if at max depth
    const atMaxDepth = depth >= maxDepth;

    if (loading) {
        return (
            <Stack tokens={{ childrenGap: 8 }}>
                <Label>Related Entity</Label>
                <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                    <Spinner size={SpinnerSize.small} />
                    <Text variant="small">Loading relationships...</Text>
                </Stack>
            </Stack>
        );
    }

    if (error) {
        return (
            <Stack tokens={{ childrenGap: 8 }}>
                <Label>Related Entity</Label>
                <Stack tokens={{ childrenGap: 8 }}>
                    <Text variant="small" styles={{ root: { color: "rgb(164, 38, 44)" } }}>
                        <Icon iconName="ErrorBadge" styles={{ root: { marginRight: 4 } }} />
                        Failed to load relationships: {error.message}
                    </Text>
                    {onRetry && (
                        <DefaultButton
                            text="Retry"
                            iconProps={{ iconName: "Refresh" }}
                            onClick={onRetry}
                        />
                    )}
                </Stack>
            </Stack>
        );
    }

    if (atMaxDepth) {
        return (
            <Stack tokens={{ childrenGap: 8 }}>
                <Label>Related Entity</Label>
                <Text variant="small" styles={{ root: { color: "rgb(164, 38, 44)" } }}>
                    <Icon iconName="Warning" styles={{ root: { marginRight: 4 } }} />
                    Maximum nesting depth ({maxDepth}) reached. Cannot add more related entities at this level.
                </Text>
            </Stack>
        );
    }

    if (relationships.length === 0) {
        return (
            <Stack tokens={{ childrenGap: 8 }}>
                <Label>Related Entity</Label>
                <Text variant="small" styles={{ root: { fontStyle: "italic" } }}>
                    No relationships available for this entity.
                </Text>
            </Stack>
        );
    }

    return (
        <Stack tokens={{ childrenGap: 8 }}>
            <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                <Label styles={{ root: { marginBottom: 0 } }}>Related Entity</Label>
                {depth > 0 && (
                    <TooltipHost content={`Nesting level: ${depth} of ${maxDepth}`}>
                        <Text variant="small" styles={{ root: { color: "rgb(96, 94, 92)" } }}>
                            (Level {depth})
                        </Text>
                    </TooltipHost>
                )}
            </Stack>

            <SearchBox
                placeholder="Search relationships..."
                value={searchText}
                onChange={handleSearchChange}
                onClear={handleSearchClear}
                disabled={disabled}
                styles={{ root: { maxWidth: 300 } }}
            />

            <Dropdown
                placeholder="Select a related entity"
                options={options}
                selectedKey={selectedRelationship}
                onChange={handleRelationshipChange}
                disabled={disabled}
                styles={{ dropdown: { maxWidth: 400 } }}
            />

            {filteredRelationships.length === 0 && searchText && (
                <Text variant="small" styles={{ root: { fontStyle: "italic", color: "rgb(96, 94, 92)" } }}>
                    No relationships match "{searchText}"
                </Text>
            )}

            {depth >= maxDepth - 1 && (
                <Text variant="small" styles={{ root: { color: "rgb(237, 125, 49)" } }}>
                    <Icon iconName="Info" styles={{ root: { marginRight: 4 } }} />
                    Approaching maximum nesting depth. Deep queries may impact performance.
                </Text>
            )}
        </Stack>
    );
};

// Made with Bob