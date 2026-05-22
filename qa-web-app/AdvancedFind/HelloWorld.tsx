import * as React from "react";
import { Label, Stack } from "@fluentui/react";

export interface IHelloWorldProps {
  entityName?: string;
  defaultView?: string;
}

/**
 * Temporary scaffold component for the Advanced Find PCF control.
 * This will be replaced by the full React component hierarchy in later prompts.
 */
export const HelloWorld: React.FC<IHelloWorldProps> = ({ entityName, defaultView }) => {
  return (
    <Stack tokens={{ childrenGap: 8, padding: 12 }}>
      <Label>Advanced Find</Label>
      <Label>Entity: {entityName ?? "Not provided"}</Label>
      <Label>Default View: {defaultView ?? "Not provided"}</Label>
    </Stack>
  );
};

// Made with Bob
