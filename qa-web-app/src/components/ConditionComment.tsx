import * as React from "react";
import {
    IconButton,
    TextField,
    TooltipHost,
    Stack,
    Text
} from "@fluentui/react";

export interface IConditionCommentProps {
    /**
     * The current comment text
     */
    comment?: string;
    /**
     * Callback when comment changes
     */
    onChange: (comment: string | undefined) => void;
    /**
     * Whether the component is disabled
     */
    disabled?: boolean;
}

/**
 * Component for adding and editing comments on query conditions.
 * Displays an icon button that opens a text field for editing.
 */
export const ConditionComment: React.FC<IConditionCommentProps> = ({
    comment,
    onChange,
    disabled = false
}) => {
    const [isEditing, setIsEditing] = React.useState(false);
    const [editValue, setEditValue] = React.useState(comment || "");

    React.useEffect(() => {
        setEditValue(comment || "");
    }, [comment]);

    const handleSave = () => {
        const trimmed = editValue.trim();
        onChange(trimmed || undefined);
        setIsEditing(false);
    };

    const handleCancel = () => {
        setEditValue(comment || "");
        setIsEditing(false);
    };

    const handleKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === "Enter" && event.ctrlKey) {
            handleSave();
        } else if (event.key === "Escape") {
            handleCancel();
        }
    };

    if (isEditing) {
        return (
            <Stack tokens={{ childrenGap: 4 }} styles={{ root: { minWidth: 300 } }}>
                <TextField
                    label="Condition Comment"
                    multiline
                    rows={3}
                    value={editValue}
                    onChange={(_, newValue) => setEditValue(newValue || "")}
                    onKeyDown={handleKeyDown}
                    placeholder="Add a note to explain this condition's purpose..."
                    autoFocus
                />
                <Stack horizontal tokens={{ childrenGap: 8 }}>
                    <IconButton
                        iconProps={{ iconName: "Accept" }}
                        title="Save comment (Ctrl+Enter)"
                        ariaLabel="Save comment"
                        onClick={handleSave}
                    />
                    <IconButton
                        iconProps={{ iconName: "Cancel" }}
                        title="Cancel (Esc)"
                        ariaLabel="Cancel"
                        onClick={handleCancel}
                    />
                </Stack>
                <Text variant="xSmall" styles={{ root: { color: "#605E5C" } }}>
                    Press Ctrl+Enter to save, Esc to cancel
                </Text>
            </Stack>
        );
    }

    const hasComment = comment && comment.trim().length > 0;

    return (
        <TooltipHost
            content={hasComment ? comment : "Add a comment to explain this condition"}
        >
            <IconButton
                iconProps={{
                    iconName: hasComment ? "CommentSolid" : "Comment",
                    styles: hasComment ? { root: { color: "#0078D4" } } : undefined
                }}
                title={hasComment ? "Edit comment" : "Add comment"}
                ariaLabel={hasComment ? "Edit comment" : "Add comment"}
                disabled={disabled}
                onClick={() => setIsEditing(true)}
            />
        </TooltipHost>
    );
};

// Made with Bob