import * as React from "react";
import {
    DefaultButton,
    DetailsList,
    Dialog,
    DialogFooter,
    DialogType,
    Dropdown,
    IDropdownOption,
    MessageBar,
    MessageBarType,
    PrimaryButton,
    SearchBox,
    Stack,
    Text
} from "@fluentui/react";

import { ISavedQuery } from "../../types/savedQuery";

export interface ILoadQueryDialogProps {
    isOpen: boolean;
    queries: ISavedQuery[];
    entities: { logicalName: string; displayName: string }[];
    onLoad: (queryId: string) => void;
    onDelete: (queryId: string) => void;
    onShare: (queryId: string) => void;
    onCancel: () => void;
    currentUserId: string;
}

export const LoadQueryDialog: React.FC<ILoadQueryDialogProps> = ({
    isOpen,
    queries,
    entities,
    onLoad,
    onDelete,
    onShare,
    onCancel,
    currentUserId
}) => {
    const [selectedId, setSelectedId] = React.useState<string | null>(null);
    const [entityFilter, setEntityFilter] = React.useState<string | undefined>(undefined);
    const [categoryFilter, setCategoryFilter] = React.useState<string | undefined>(undefined);
    const [searchText, setSearchText] = React.useState("");

    React.useEffect(() => {
        if (isOpen) {
            setSelectedId(null);
            setEntityFilter(undefined);
            setCategoryFilter(undefined);
            setSearchText("");
        }
    }, [isOpen]);

    const entityOptions: IDropdownOption[] = [
        { key: "", text: "All entities" },
        ...entities.map((entity) => ({ key: entity.logicalName, text: entity.displayName }))
    ];

    const categoryOptions: IDropdownOption[] = [
        { key: "", text: "All categories" },
        ...Array.from(new Set(queries.map((query) => query.category).filter(Boolean) as string[]))
            .sort()
            .map((category) => ({ key: category, text: category }))
    ];

    const filteredQueries = queries.filter((query) => {
        if (entityFilter && query.entityName !== entityFilter) {
            return false;
        }

        if (categoryFilter && query.category !== categoryFilter) {
            return false;
        }

        if (searchText.trim()) {
            const normalizedSearch = searchText.trim().toLowerCase();
            return (
                query.name.toLowerCase().includes(normalizedSearch) ||
                (query.description ?? "").toLowerCase().includes(normalizedSearch)
            );
        }

        return true;
    });

    const selectedQuery = filteredQueries.find((query) => query.id === selectedId) ?? null;

    return (
        <Dialog
            hidden={!isOpen}
            onDismiss={onCancel}
            minWidth={720}
            dialogContentProps={{
                type: DialogType.largeHeader,
                title: "Load Query",
                subText: "Search saved queries, templates, and shared views."
            }}
        >
            <Stack tokens={{ childrenGap: 12 }}>
                <Stack horizontal tokens={{ childrenGap: 12 }} wrap>
                    <Dropdown
                        label="Entity"
                        selectedKey={entityFilter ?? ""}
                        options={entityOptions}
                        onChange={(_, option) => setEntityFilter((option?.key as string) || undefined)}
                        styles={{ root: { minWidth: 220 } }}
                    />
                    <Dropdown
                        label="Category"
                        selectedKey={categoryFilter ?? ""}
                        options={categoryOptions}
                        onChange={(_, option) => setCategoryFilter((option?.key as string) || undefined)}
                        styles={{ root: { minWidth: 220 } }}
                    />
                    <SearchBox
                        placeholder="Search by query name"
                        value={searchText}
                        onChange={(_, value) => setSearchText(value ?? "")}
                    />
                </Stack>

                <DetailsList
                    items={filteredQueries}
                    selectionMode={1}
                    columns={[
                        {
                            key: "name",
                            name: "Name",
                            fieldName: "name",
                            minWidth: 160,
                            onRender: (item?: ISavedQuery) => (
                                <Stack tokens={{ childrenGap: 2 }}>
                                    <Text nowrap={true} title={item?.description}>{item?.name}</Text>
                                    {item?.isTemplate ? <Text variant="small">Template</Text> : null}
                                </Stack>
                            )
                        },
                        {
                            key: "entity",
                            name: "Entity",
                            fieldName: "entityName",
                            minWidth: 100
                        },
                        {
                            key: "category",
                            name: "Category",
                            fieldName: "category",
                            minWidth: 90
                        },
                        {
                            key: "visibility",
                            name: "Visibility",
                            minWidth: 80,
                            onRender: (item?: ISavedQuery) => <span>{item?.isPublic ? "Public" : "Private"}</span>
                        },
                        {
                            key: "modifiedOn",
                            name: "Modified",
                            minWidth: 140,
                            onRender: (item?: ISavedQuery) => <span>{item?.modifiedOn.toLocaleString()}</span>
                        }
                    ]}
                    onActiveItemChanged={(item?: ISavedQuery) => setSelectedId(item?.id ?? null)}
                />

                {selectedQuery ? (
                    <MessageBar messageBarType={MessageBarType.info}>
                        <strong>{selectedQuery.name}</strong>
                        {selectedQuery.description ? ` - ${selectedQuery.description}` : ""}
                    </MessageBar>
                ) : null}
            </Stack>

            <DialogFooter>
                <PrimaryButton
                    text="Load"
                    onClick={() => selectedId && onLoad(selectedId)}
                    disabled={!selectedId}
                />
                <DefaultButton
                    text="Delete"
                    onClick={() => selectedId && onDelete(selectedId)}
                    disabled={!selectedId || selectedQuery?.createdBy !== currentUserId}
                />
                <DefaultButton
                    text="Share"
                    onClick={() => selectedId && onShare(selectedId)}
                    disabled={!selectedId || !selectedQuery?.isPublic}
                />
                <DefaultButton text="Close" onClick={onCancel} />
            </DialogFooter>
        </Dialog>
    );
};

// Made with Bob
