/**
 * Export Progress Dialog Component
 * Shows progress for large dataset exports with cancellation support.
 */

import React from "react";
import {
    Dialog,
    DialogType,
    DialogFooter,
    DefaultButton,
    ProgressIndicator,
    Stack,
    Text
} from "@fluentui/react";

/**
 * Export progress dialog props.
 */
export interface IExportProgressDialogProps {
    /**
     * Whether dialog is visible.
     */
    isOpen: boolean;
    /**
     * Current progress (0-100).
     */
    progress: number;
    /**
     * Current record being processed.
     */
    current: number;
    /**
     * Total records to process.
     */
    total: number;
    /**
     * Status message.
     */
    status: string;
    /**
     * Whether export can be cancelled.
     */
    canCancel?: boolean;
    /**
     * Callback when cancel is clicked.
     */
    onCancel?: () => void;
}

/**
 * Export Progress Dialog Component.
 */
export const ExportProgressDialog: React.FC<IExportProgressDialogProps> = ({
    isOpen,
    progress,
    current,
    total,
    status,
    canCancel = true,
    onCancel
}) => {
    const percentage = progress / 100;

    return (
        <Dialog
            hidden={!isOpen}
            dialogContentProps={{
                type: DialogType.normal,
                title: "Exporting Data",
                subText: status
            }}
            modalProps={{
                isBlocking: true,
                styles: { main: { maxWidth: 450 } }
            }}
        >
            <Stack tokens={{ childrenGap: 15 }}>
                <ProgressIndicator
                    label={`Processing records ${current} of ${total}`}
                    percentComplete={percentage}
                />
                
                <Text variant="small">
                    {progress}% complete
                </Text>
            </Stack>

            {canCancel && onCancel && (
                <DialogFooter>
                    <DefaultButton onClick={onCancel} text="Cancel" />
                </DialogFooter>
            )}
        </Dialog>
    );
};

// Made with Bob