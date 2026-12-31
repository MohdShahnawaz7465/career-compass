'use client';

import { Sandpack } from '@codesandbox/sandpack-react';

export default function SandpackChallenge({ files }: { files: Record<string, string> }) {
  return (
    <Sandpack
      template="react"
      theme="light"
      files={files}
      options={{
        showNavigator: false,
        showLineNumbers: true,
        showRefreshButton: true,
        editorHeight: 360,
      }}
    />
  );
}
