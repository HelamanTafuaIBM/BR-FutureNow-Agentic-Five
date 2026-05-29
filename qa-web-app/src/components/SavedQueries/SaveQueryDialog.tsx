import * as React from "react";
import {
    Checkbox,
    DefaultButton,
    Dialog,
    DialogFooter,
    DialogType,
    Dropdown,
    IDropdownOption,
    MessageBar,
    MessageBarType,
    PrimaryButton,
    Stack,
    TextField,
    Toggle
} from "@fluentui/react";

import { ISavedQuery, QueryCategory } from "../../types/savedQuery";

export interface ISaveQueryDialogProps {
    isOpen: boolean;
    initialValue?: Partial<ISavedQuery>;
    onSave: (value: {
        name: string;
        description?: string;
        category?: string;
        isPublic: boolean;
        isTemplate: boolean;
    }) => Promise<void>;
    onCancel: () => void;
}

const categoryOptions: IDropdownOption[] = Object.values(QueryCategory).map((category) => ({
    key: category,
    text: category
}));

export const SaveQueryDialog: React.FC<ISaveQueryDialogProps> = ({
    isOpen,
    initialValue,
    onSave,
    onCancel
}) => {
    const [name, setName] = React.useState(initialValue?.name ?? "");
    const [description, setDescription] = React.useState(initialValue?.description ?? "");
    const [category, setCategory] = React.useState<string | undefined>(initialValue?.category);
    const [isPublic, setIsPublic] = React.useState(initialValue?.isPublic ?? false);
    const [isTemplate, setIsTemplate] = React.useState(initialValue?.isTemplate ?? false);
    const [error, setError] = React.useState<string>("");
    const [saving, setSaving] = React.useState(false);

    React.useEffect(() => {
        if (!isOpen) {
            return;
        }

        setName(initialValue?.name ?? "");
        setDescription(initialValue?.description ?? "");
        setCategory(initialValue?.category);
        setIsPublic(initialValue?.isPublic ?? false);
        setIsTemplate(initialValue?.isTemplate ?? false);
        setError("");
        setSaving(false);
    }, [initialValue, isOpen]);

    const handleSave = React.useCallback(async () => {
        const trimmedName = name.trim();

        if (!trimmedName) {
            setError("Query name is required.");
            return;
        }

        setSaving(true);
        setError("");

        try {
            await onSave({
                name: trimmedName,
                description: description.trim() || undefined,
                category,
                isPublic,
                isTemplate
            });
        } catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : "Unable to save query.");
        } finally {
            setSaving(false);
        }
    }, [category, description, isPublic, isTemplate, name, onSave]);

    return (
        <Dialog
            hidden={!isOpen}
            onDismiss={onCancel}
            dialogContentProps={{
                type: DialogType.largeHeader,
                title: "Save Query",
                subText: "Store the current query for reuse or share it as a template."
            }}
        >
            <Stack tokens={{ childrenGap: 12 }}>
                {error ? (
                    <MessageBar messageBarType={MessageBarType.error}>
                        {error}
                    </MessageBar>
                ) : null}

                <TextField
                    label="Query Name"
                    required={true}
                    value={name}
                    onChange={(_, value) => setName(value ?? "")}
                />

                <TextField
                    label="Description"
                    multiline={true}
                    rows={3}
                    value={description}
                    onChange={(_, value) => setDescription(value ?? "")}
                />

                <Dropdown
                    label="Category"
                    selectedKey={category}
                    options={categoryOptions}
                    onChange={(_, option) => setCategory(option?.key as string | undefined)}
                    placeholder="Select a category"
                />

                <Toggle
                    label="Visibility"
                    onText="Public"
                    offText="Private"
                    checked={isPublic}
                    onChange={(_, checked) => setIsPublic(Boolean(checked))}
                />

                <Checkbox
                    label="Mark as template"
                    checked={isTemplate}
                    onChange={(_, checked) => setIsTemplate(Boolean(checked))}
                />
            </Stack>

            <DialogFooter>
                <PrimaryButton text="Save" onClick={() => void handleSave()} disabled={saving} />
                <DefaultButton text="Cancel" onClick={onCancel} disabled={saving} />
            </DialogFooter>
        </Dialog>
    );
};

// Made with Bob
