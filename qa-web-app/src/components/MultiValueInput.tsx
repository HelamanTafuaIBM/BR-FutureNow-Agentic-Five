import * as React from "react";
import {
    DefaultButton,
    Dialog,
    DialogFooter,
    DialogType,
    IconButton,
    Label,
    PrimaryButton,
    Stack,
    Text,
    TextField,
    MessageBar,
    MessageBarType
} from "@fluentui/react";

export interface IMultiValueInputProps {
    /**
     * Current values
     */
    values: string[];
    /**
     * Label for the input
     */
    label?: string;
    /**
     * Placeholder text
     */
    placeholder?: string;
    /**
     * Maximum number of values allowed (default: 1000)
     */
    maxValues?: number;
    /**
     * Callback when values change
     */
    onChange: (values: string[]) => void;
    /**
     * Optional value type for validation
     */
    valueType?: "string" | "number" | "guid";
    /**
     * Whether the input is disabled
     */
    disabled?: boolean;
}

/**
 * Multi-value input component for bulk value entry.
 * Supports comma-separated input, paste from clipboard, and file import.
 */
export const MultiValueInput: React.FC<IMultiValueInputProps> = ({
    values,
    label,
    placeholder = "Enter values separated by commas",
    maxValues = 1000,
    onChange,
    valueType = "string",
    disabled = false
}) => {
    const [isDialogOpen, setIsDialogOpen] = React.useState(false);
    const [bulkText, setBulkText] = React.useState("");
    const [validationError, setValidationError] = React.useState<string | null>(null);

    const displayText = React.useMemo(() => {
        if (values.length === 0) {
            return "";
        }
        if (values.length <= 3) {
            return values.join(", ");
        }
        return `${values.slice(0, 3).join(", ")}... (+${values.length - 3} more)`;
    }, [values]);

    const validateValue = (value: string): boolean => {
        if (!value.trim()) {
            return false;
        }

        switch (valueType) {
            case "number":
                return !isNaN(Number(value));
            case "guid":
                return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
            case "string":
            default:
                return true;
        }
    };

    const parseValues = (text: string): { valid: string[]; invalid: string[] } => {
        const lines = text.split(/[\n,;]/);
        const valid: string[] = [];
        const invalid: string[] = [];

        lines.forEach((line) => {
            const trimmed = line.trim();
            if (trimmed) {
                if (validateValue(trimmed)) {
                    valid.push(trimmed);
                } else {
                    invalid.push(trimmed);
                }
            }
        });

        return { valid, invalid };
    };

    const handleBulkInput = () => {
        const { valid, invalid } = parseValues(bulkText);

        if (invalid.length > 0) {
            setValidationError(`${invalid.length} invalid value(s) found. Only valid values will be added.`);
        } else {
            setValidationError(null);
        }

        if (valid.length > maxValues) {
            setValidationError(`Too many values. Maximum ${maxValues} values allowed. Only first ${maxValues} will be added.`);
            onChange(valid.slice(0, maxValues));
        } else {
            onChange(valid);
        }

        if (valid.length > 0) {
            setIsDialogOpen(false);
            setBulkText("");
        }
    };

    const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) {
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target?.result as string;
            setBulkText(text);
        };
        reader.readAsText(file);
    };

    const handlePasteFromClipboard = async () => {
        try {
            const text = await navigator.clipboard.readText();
            setBulkText(text);
        } catch (error) {
            setValidationError("Failed to read from clipboard. Please paste manually.");
        }
    };

    const handleClear = () => {
        onChange([]);
        setValidationError(null);
    };

    return (
        <Stack tokens={{ childrenGap: 4 }}>
            {label && <Label>{label}</Label>}
            <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="end">
                <TextField
                    value={displayText}
                    placeholder={placeholder}
                    readOnly
                    disabled={disabled}
                    styles={{ root: { flexGrow: 1 } }}
                    onClick={() => !disabled && setIsDialogOpen(true)}
                />
                <IconButton
                    iconProps={{ iconName: "Edit" }}
                    title="Edit values"
                    ariaLabel="Edit values"
                    disabled={disabled}
                    onClick={() => setIsDialogOpen(true)}
                />
                {values.length > 0 && (
                    <IconButton
                        iconProps={{ iconName: "Clear" }}
                        title="Clear all values"
                        ariaLabel="Clear all values"
                        disabled={disabled}
                        onClick={handleClear}
                    />
                )}
            </Stack>
            {values.length > 0 && (
                <Text variant="small" styles={{ root: { color: "#605E5C" } }}>
                    {values.length} value{values.length !== 1 ? "s" : ""} selected
                </Text>
            )}

            <Dialog
                hidden={!isDialogOpen}
                onDismiss={() => setIsDialogOpen(false)}
                dialogContentProps={{
                    type: DialogType.normal,
                    title: "Bulk Value Input",
                    subText: "Enter values separated by commas, semicolons, or new lines. You can also paste from clipboard or import from a file."
                }}
                modalProps={{
                    isBlocking: false,
                    styles: { main: { maxWidth: 600 } }
                }}
            >
                <Stack tokens={{ childrenGap: 12 }}>
                    {validationError && (
                        <MessageBar
                            messageBarType={MessageBarType.warning}
                            onDismiss={() => setValidationError(null)}
                        >
                            {validationError}
                        </MessageBar>
                    )}

                    <Stack horizontal tokens={{ childrenGap: 8 }}>
                        <DefaultButton
                            text="Paste from Clipboard"
                            iconProps={{ iconName: "Paste" }}
                            onClick={handlePasteFromClipboard}
                        />
                        <DefaultButton
                            text="Import from File"
                            iconProps={{ iconName: "OpenFile" }}
                            onClick={() => document.getElementById("file-import-input")?.click()}
                        />
                        <input
                            id="file-import-input"
                            type="file"
                            accept=".txt,.csv"
                            style={{ display: "none" }}
                            onChange={handleFileImport}
                        />
                    </Stack>

                    <TextField
                        label={`Enter values (max ${maxValues})`}
                        multiline
                        rows={10}
                        value={bulkText}
                        onChange={(_, newValue) => setBulkText(newValue || "")}
                        placeholder="Value1, Value2, Value3&#10;or one per line"
                    />

                    <Text variant="small">
                        Current: {parseValues(bulkText).valid.length} valid value(s)
                        {parseValues(bulkText).invalid.length > 0 && `, ${parseValues(bulkText).invalid.length} invalid`}
                    </Text>
                </Stack>

                <DialogFooter>
                    <PrimaryButton
                        text="Apply"
                        onClick={handleBulkInput}
                        disabled={parseValues(bulkText).valid.length === 0}
                    />
                    <DefaultButton text="Cancel" onClick={() => setIsDialogOpen(false)} />
                </DialogFooter>
            </Dialog>
        </Stack>
    );
};

// Made with Bob