import * as React from "react";
import {
    Slider,
    Stack,
    TextField,
    Text,
    Dropdown,
    IDropdownOption,
    DatePicker,
    Label
} from "@fluentui/react";
import { AttributeType } from "../types";

/**
 * Props for number range slider input
 */
export interface INumberRangeInputProps {
    value: number;
    min?: number;
    max?: number;
    step?: number;
    onChange: (value: number) => void;
    label?: string;
    disabled?: boolean;
}

/**
 * Number input with optional range slider
 */
export const NumberRangeInput: React.FC<INumberRangeInputProps> = ({
    value,
    min = 0,
    max = 100,
    step = 1,
    onChange,
    label,
    disabled = false
}) => {
    const [showSlider, setShowSlider] = React.useState(false);

    return (
        <Stack tokens={{ childrenGap: 4 }}>
            {label && <Label>{label}</Label>}
            <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="end">
                <TextField
                    type="number"
                    value={String(value)}
                    onChange={(_, newValue) => {
                        const num = Number(newValue);
                        if (!isNaN(num)) {
                            onChange(num);
                        }
                    }}
                    disabled={disabled}
                    styles={{ root: { width: 120 } }}
                />
                <Text
                    variant="small"
                    styles={{
                        root: {
                            cursor: "pointer",
                            color: "#0078D4",
                            textDecoration: "underline",
                            paddingBottom: 8
                        }
                    }}
                    onClick={() => setShowSlider(!showSlider)}
                >
                    {showSlider ? "Hide" : "Show"} slider
                </Text>
            </Stack>
            {showSlider && (
                <Slider
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    onChange={onChange}
                    showValue
                    disabled={disabled}
                />
            )}
        </Stack>
    );
};

/**
 * Props for date input with presets
 */
export interface IDateInputWithPresetsProps {
    value?: Date;
    onChange: (value: Date | undefined) => void;
    label?: string;
    disabled?: boolean;
}

/**
 * Date input with common preset options
 */
export const DateInputWithPresets: React.FC<IDateInputWithPresetsProps> = ({
    value,
    onChange,
    label,
    disabled = false
}) => {
    const presetOptions: IDropdownOption[] = [
        { key: "custom", text: "Custom date..." },
        { key: "today", text: "Today" },
        { key: "yesterday", text: "Yesterday" },
        { key: "tomorrow", text: "Tomorrow" },
        { key: "week-start", text: "Start of this week" },
        { key: "week-end", text: "End of this week" },
        { key: "month-start", text: "Start of this month" },
        { key: "month-end", text: "End of this month" },
        { key: "year-start", text: "Start of this year" },
        { key: "year-end", text: "End of this year" }
    ];

    const handlePresetChange = (option: IDropdownOption | undefined) => {
        if (!option) return;

        const now = new Date();
        let newDate: Date | undefined;

        switch (option.key) {
            case "today":
                newDate = now;
                break;
            case "yesterday":
                newDate = new Date(now);
                newDate.setDate(newDate.getDate() - 1);
                break;
            case "tomorrow":
                newDate = new Date(now);
                newDate.setDate(newDate.getDate() + 1);
                break;
            case "week-start":
                newDate = new Date(now);
                newDate.setDate(newDate.getDate() - newDate.getDay());
                break;
            case "week-end":
                newDate = new Date(now);
                newDate.setDate(newDate.getDate() + (6 - newDate.getDay()));
                break;
            case "month-start":
                newDate = new Date(now.getFullYear(), now.getMonth(), 1);
                break;
            case "month-end":
                newDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                break;
            case "year-start":
                newDate = new Date(now.getFullYear(), 0, 1);
                break;
            case "year-end":
                newDate = new Date(now.getFullYear(), 11, 31);
                break;
            case "custom":
            default:
                return;
        }

        if (newDate) {
            onChange(newDate);
        }
    };

    return (
        <Stack tokens={{ childrenGap: 8 }}>
            {label && <Label>{label}</Label>}
            <Dropdown
                placeholder="Select a preset..."
                options={presetOptions}
                onChange={(_, option) => handlePresetChange(option)}
                disabled={disabled}
                styles={{ dropdown: { minWidth: 200 } }}
            />
            <DatePicker
                value={value}
                onSelectDate={(date) => onChange(date || undefined)}
                disabled={disabled}
                placeholder="Or select a custom date..."
            />
        </Stack>
    );
};

/**
 * Props for autocomplete string input
 */
export interface IAutocompleteStringInputProps {
    value: string;
    suggestions: string[];
    onChange: (value: string) => void;
    label?: string;
    placeholder?: string;
    disabled?: boolean;
}

/**
 * String input with autocomplete from existing values
 */
export const AutocompleteStringInput: React.FC<IAutocompleteStringInputProps> = ({
    value,
    suggestions,
    onChange,
    label,
    placeholder,
    disabled = false
}) => {
    const [filteredSuggestions, setFilteredSuggestions] = React.useState<string[]>([]);
    const [showSuggestions, setShowSuggestions] = React.useState(false);

    const handleInputChange = (newValue: string) => {
        onChange(newValue);

        if (newValue.length > 0) {
            const filtered = suggestions.filter((s) =>
                s.toLowerCase().includes(newValue.toLowerCase())
            );
            setFilteredSuggestions(filtered.slice(0, 10));
            setShowSuggestions(filtered.length > 0);
        } else {
            setShowSuggestions(false);
        }
    };

    const handleSuggestionClick = (suggestion: string) => {
        onChange(suggestion);
        setShowSuggestions(false);
    };

    return (
        <Stack tokens={{ childrenGap: 4 }} styles={{ root: { position: "relative" } }}>
            <TextField
                label={label}
                value={value}
                onChange={(_, newValue) => handleInputChange(newValue || "")}
                placeholder={placeholder}
                disabled={disabled}
                onFocus={() => {
                    if (value.length > 0 && filteredSuggestions.length > 0) {
                        setShowSuggestions(true);
                    }
                }}
                onBlur={() => {
                    // Delay to allow click on suggestion
                    setTimeout(() => setShowSuggestions(false), 200);
                }}
            />
            {showSuggestions && filteredSuggestions.length > 0 && (
                <Stack
                    styles={{
                        root: {
                            position: "absolute",
                            top: "100%",
                            left: 0,
                            right: 0,
                            backgroundColor: "white",
                            border: "1px solid #ccc",
                            borderRadius: 2,
                            maxHeight: 200,
                            overflowY: "auto",
                            zIndex: 1000,
                            boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
                        }
                    }}
                >
                    {filteredSuggestions.map((suggestion, index) => (
                        <div
                            key={index}
                            style={{
                                padding: "8px 12px",
                                cursor: "pointer",
                                borderBottom: index < filteredSuggestions.length - 1 ? "1px solid #eee" : "none"
                            }}
                            onMouseDown={() => handleSuggestionClick(suggestion)}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = "#f3f2f1";
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = "white";
                            }}
                        >
                            <Text>{suggestion}</Text>
                        </div>
                    ))}
                </Stack>
            )}
        </Stack>
    );
};

/**
 * Gets appropriate enhanced input component based on attribute type
 */
export function getEnhancedInputComponent(
    attributeType: AttributeType,
    useEnhanced: boolean
): "default" | "number-range" | "date-presets" | "autocomplete" {
    if (!useEnhanced) {
        return "default";
    }

    switch (attributeType) {
        case AttributeType.Integer:
        case AttributeType.Decimal:
        case AttributeType.Double:
        case AttributeType.Money:
            return "number-range";
        case AttributeType.DateTime:
            return "date-presets";
        case AttributeType.String:
        case AttributeType.Memo:
            return "autocomplete";
        default:
            return "default";
    }
}

// Made with Bob