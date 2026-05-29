import * as React from "react";
import {
    DefaultButton,
    IconButton,
    Label,
    Stack,
    Text
} from "@fluentui/react";

import { IRecentQueryEntry } from "../../types/savedQuery";

export interface IQueryHistoryProps {
    history: IRecentQueryEntry[];
    onRerun: (entry: IRecentQueryEntry) => void;
    onSaveFromHistory: (entry: IRecentQueryEntry) => void;
    onClearHistory: () => void;
}

export const QueryHistory: React.FC<IQueryHistoryProps> = ({
    history,
    onRerun,
    onSaveFromHistory,
    onClearHistory
}) => {
    return (
        <Stack
            tokens={{ childrenGap: 8, padding: 12 }}
            styles={{ root: { border: "1px solid #edebe9", borderRadius: 4 } }}
            aria-label="Query history section"
        >
            <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
                <Label>Recent Queries</Label>
                <DefaultButton
                    text="Clear History"
                    onClick={onClearHistory}
                    disabled={history.length === 0}
                />
            </Stack>

            {history.length === 0 ? (
                <Text variant="small">No recent queries yet.</Text>
            ) : history.map((entry) => (
                <Stack
                    key={entry.id}
                    horizontal
                    horizontalAlign="space-between"
                    verticalAlign="center"
                    tokens={{ childrenGap: 8 }}
                    styles={{ root: { borderTop: "1px solid #f3f2f1", paddingTop: 8 } }}
                >
                    <Stack tokens={{ childrenGap: 2 }}>
                        <Text>{entry.name}</Text>
                        <Text variant="small">
                            {entry.entityName} • {entry.executedOn.toLocaleString()}
                        </Text>
                    </Stack>
                    <Stack horizontal tokens={{ childrenGap: 4 }}>
                        <IconButton
                            iconProps={{ iconName: "Play" }}
                            title="Run query again"
                            ariaLabel="Run query again"
                            onClick={() => onRerun(entry)}
                        />
                        <IconButton
                            iconProps={{ iconName: "Save" }}
                            title="Save from history"
                            ariaLabel="Save from history"
                            onClick={() => onSaveFromHistory(entry)}
                        />
                    </Stack>
                </Stack>
            ))}
        </Stack>
    );
};

// Made with Bob
