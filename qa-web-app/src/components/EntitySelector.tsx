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
    Text
} from "@fluentui/react";

import { IEntityMetadata } from "../types";

export interface IEntitySelectorProps {
    entities: IEntityMetadata[];
    selectedEntity: string | null;
    onEntityChange: (entityName: string) => void;
    disabled: boolean;
    loading?: boolean;
    error?: Error | null;
    onRetry?: () => void;
}

const customEntityHeaderKey = "custom-header";
const systemEntityHeaderKey = "system-header";

const buildEntityIcon = (entity: IEntityMetadata): string => (entity.isCustomEntity ? "⚙️" : "📦");

/**
 * Presents the list of readable Dataverse entities available to the current user.
 */
export const EntitySelector: React.FC<IEntitySelectorProps> = ({
    entities,
    selectedEntity,
    onEntityChange,
    disabled,
    loading = false,
    error = null,
    onRetry
}) => {
    const [searchText, setSearchText] = React.useState<string>("");
    const announcementId = React.useMemo(() => "advanced-find-entity-selector-status", []);

    const filteredEntities = React.useMemo(() => {
        const normalizedSearch = searchText.trim().toLowerCase();

        if (!normalizedSearch) {
            return entities;
        }

        return entities.filter((entity) => {
            return entity.displayName.toLowerCase().includes(normalizedSearch) ||
                entity.logicalName.toLowerCase().includes(normalizedSearch);
        });
    }, [entities, searchText]);

    const options = React.useMemo<IDropdownOption[]>(() => {
        const customEntities = filteredEntities.filter((entity) => entity.isCustomEntity);
        const systemEntities = filteredEntities.filter((entity) => !entity.isCustomEntity);
        const buildEntityOptions = (groupEntities: IEntityMetadata[]): IDropdownOption[] =>
            groupEntities.map((entity) => ({
                key: entity.logicalName,
                text: `${buildEntityIcon(entity)} ${entity.displayName}`,
                data: entity,
                title: `${entity.displayName} (${entity.logicalName})`
            }));

        const nextOptions: IDropdownOption[] = [];

        if (customEntities.length > 0) {
            nextOptions.push({
                key: customEntityHeaderKey,
                text: `Custom entities (${customEntities.length})`,
                itemType: 2
            });
            nextOptions.push(...buildEntityOptions(customEntities));
        }

        if (systemEntities.length > 0) {
            nextOptions.push({
                key: systemEntityHeaderKey,
                text: `System entities (${systemEntities.length})`,
                itemType: 2
            });
            nextOptions.push(...buildEntityOptions(systemEntities));
        }

        return nextOptions;
    }, [filteredEntities]);

    const selectedEntityDisplay = React.useMemo(() => {
        return entities.find((entity) => entity.logicalName === selectedEntity)?.displayName ?? selectedEntity;
    }, [entities, selectedEntity]);

    const statusMessage = loading
        ? "Loading available entities."
        : error
            ? `Entity loading failed: ${error.message}`
            : filteredEntities.length === 0
                ? "No entities available."
                : `${filteredEntities.length} entities available.`;

    return (
        <Stack
            tokens={{ childrenGap: 8 }}
            aria-label="Entity selector section"
            styles={{ root: { border: "1px solid #edebe9", borderRadius: 4, padding: 12 } }}
        >
            <Stack horizontal horizontalAlign="space-between" verticalAlign="center" wrap>
                <Label htmlFor="advanced-find-entity-selector">Entity</Label>
                <Text variant="small">{filteredEntities.length} available</Text>
            </Stack>

            <SearchBox
                ariaLabel="Search available entities"
                placeholder="Search entities by display or logical name"
                value={searchText}
                disabled={disabled || loading || entities.length === 0}
                onChange={(_event, value) => setSearchText(value ?? "")}
            />

            {loading ? <Spinner label="Loading entities..." size={SpinnerSize.small} /> : null}

            {error ? (
                <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }} wrap>
                    <Text variant="small" styles={{ root: { color: "#a4262c" } }}>
                        {error.message}
                    </Text>
                    {onRetry ? (
                        <DefaultButton
                            text="Retry"
                            onClick={onRetry}
                            ariaLabel="Retry loading available entities"
                        />
                    ) : null}
                </Stack>
            ) : null}

            <Dropdown
                id="advanced-find-entity-selector"
                ariaLabel="Select Dataverse entity"
                placeholder={
                    entities.length === 0
                        ? "No entities available"
                        : filteredEntities.length === 0
                            ? "No matching entities"
                            : "Choose an entity"
                }
                selectedKey={selectedEntity ?? undefined}
                options={options}
                disabled={disabled || loading || filteredEntities.length === 0}
                onChange={(_event, option) => {
                    if (option?.key && option.key !== customEntityHeaderKey && option.key !== systemEntityHeaderKey) {
                        onEntityChange(String(option.key));
                    }
                }}
            />

            <Text id={announcementId} aria-live="polite" variant="small">
                {statusMessage}
            </Text>

            <Text variant="small">
                {selectedEntity
                    ? `Selected entity: ${selectedEntityDisplay}`
                    : entities.length === 0
                        ? "No entities available for the current user."
                        : "No entity selected"}
            </Text>
        </Stack>
    );
};

// Made with Bob