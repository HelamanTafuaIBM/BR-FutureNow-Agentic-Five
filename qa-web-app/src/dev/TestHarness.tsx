import * as React from "react";
import {
    DefaultButton,
    Dropdown,
    IDropdownOption,
    Label,
    MessageBar,
    MessageBarType,
    PrimaryButton,
    Stack,
    Text,
    Toggle
} from "@fluentui/react";

import { mockDataverseService } from "../mocks/mockDataverseService";
import { mockEntities, mockQueryDefinition } from "../mocks/mockData";
import { mockMcpService } from "../mocks/mockMcpService";

const serviceModeOptions: IDropdownOption[] = [
    { key: "mock", text: "Mock Services" },
    { key: "real", text: "Real Services" }
];

/**
 * Standalone development harness for testing component/service behavior without D365.
 */
export const TestHarness: React.FC = () => {
    const [serviceMode, setServiceMode] = React.useState<"mock" | "real">("mock");
    const [injectMcpError, setInjectMcpError] = React.useState<boolean>(false);
    const [injectDataverseError, setInjectDataverseError] = React.useState<boolean>(false);
    const [performanceMs, setPerformanceMs] = React.useState<number | null>(null);
    const [stateSnapshot, setStateSnapshot] = React.useState<string>("");
    const [statusMessage, setStatusMessage] = React.useState<string>("Harness ready.");
    const [statusType, setStatusType] = React.useState<MessageBarType>(MessageBarType.info);

    const runScenario = React.useCallback(async () => {
        const startTime = Date.now();

        try {
            if (serviceMode === "mock") {
                mockMcpService.setScenario({ forceError: injectMcpError });
                mockDataverseService.setScenario({ forceError: injectDataverseError });

                await mockMcpService.initialize("mock://mcp");
                const schema = await mockMcpService.getSchema();
                const results = await mockDataverseService.executeQuery(mockQueryDefinition);

                setStateSnapshot(JSON.stringify({
                    mode: serviceMode,
                    entityCount: schema.length,
                    firstEntity: schema[0]?.displayName ?? null,
                    resultCount: results.length,
                    sampleResult: results[0] ?? null
                }, null, 2));
                setStatusType(MessageBarType.success);
                setStatusMessage("Mock scenario executed successfully.");
            } else {
                setStateSnapshot(JSON.stringify({
                    mode: serviceMode,
                    note: "Real service mode placeholder. Connect to live MCP/Dataverse in later prompts."
                }, null, 2));
                setStatusType(MessageBarType.warning);
                setStatusMessage("Real mode is a placeholder in the local harness.");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Unknown harness error.";
            setStateSnapshot(JSON.stringify({
                mode: serviceMode,
                error: message
            }, null, 2));
            setStatusType(MessageBarType.error);
            setStatusMessage(message);
        } finally {
            setPerformanceMs(Date.now() - startTime);
        }
    }, [injectDataverseError, injectMcpError, serviceMode]);

    const resetScenario = React.useCallback(() => {
        mockMcpService.reset();
        mockDataverseService.reset();
        setInjectMcpError(false);
        setInjectDataverseError(false);
        setPerformanceMs(null);
        setStateSnapshot("");
        setStatusMessage("Harness reset.");
        setStatusType(MessageBarType.info);
    }, []);

    return (
        <Stack tokens={{ childrenGap: 16, padding: 16 }} aria-label="Development test harness">
            <Stack tokens={{ childrenGap: 4 }}>
                <Text variant="xLarge">Advanced Find Test Harness</Text>
                <Text variant="small">
                    Standalone development surface for mock service validation and state inspection.
                </Text>
            </Stack>

            <MessageBar messageBarType={statusType} isMultiline={false}>
                {statusMessage}
            </MessageBar>

            <Stack
                horizontal
                wrap
                tokens={{ childrenGap: 16 }}
                styles={{ root: { border: "1px solid #edebe9", borderRadius: 4, padding: 12 } }}
            >
                <Dropdown
                    label="Service Mode"
                    ariaLabel="Service mode"
                    selectedKey={serviceMode}
                    options={serviceModeOptions}
                    styles={{ dropdown: { minWidth: 220 } }}
                    onChange={(_event, option) => {
                        if (option?.key === "mock" || option?.key === "real") {
                            setServiceMode(option.key);
                        }
                    }}
                />
                <Toggle
                    label="Inject MCP Error"
                    checked={injectMcpError}
                    onChange={(_event, checked) => setInjectMcpError(Boolean(checked))}
                />
                <Toggle
                    label="Inject Dataverse Error"
                    checked={injectDataverseError}
                    onChange={(_event, checked) => setInjectDataverseError(Boolean(checked))}
                />
                <PrimaryButton text="Run Scenario" onClick={() => void runScenario()} />
                <DefaultButton text="Reset" onClick={resetScenario} />
            </Stack>

            <Stack
                horizontal
                wrap
                tokens={{ childrenGap: 16 }}
                styles={{ root: { border: "1px solid #edebe9", borderRadius: 4, padding: 12 } }}
            >
                <Stack tokens={{ childrenGap: 8 }} styles={{ root: { minWidth: 260 } }}>
                    <Label>Performance Monitor</Label>
                    <Text variant="small">
                        Last run: {performanceMs !== null ? `${performanceMs} ms` : "Not executed"}
                    </Text>
                    <Text variant="small">Available mock entities: {mockEntities.length}</Text>
                </Stack>

                <Stack tokens={{ childrenGap: 8 }} styles={{ root: { minWidth: 320, flexGrow: 1 } }}>
                    <Label>State Inspector</Label>
                    <pre
                        style={{
                            margin: 0,
                            padding: 12,
                            background: "#f3f2f1",
                            borderRadius: 4,
                            minHeight: 220,
                            overflowX: "auto"
                        }}
                    >
                        {stateSnapshot || "No state snapshot yet."}
                    </pre>
                </Stack>
            </Stack>
        </Stack>
    );
};

// Made with Bob