import { useEffect, useState } from "react";
import { ScrollView, Text } from "react-native";

let globalLogs: string[] = [];
export function log(message: any) {
  console.log(message);
  globalLogs.push(JSON.stringify(message));
}

export default function DebugScreen() {
  const [logs, setLogs] = useState(globalLogs);

  useEffect(() => {
    const interval = setInterval(() => setLogs([...globalLogs]), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <ScrollView style={{ padding: 20 , backgroundColor: "#f9f9f9"}}>
      {logs.map((l, i) => (
        <Text key={i} style={{ marginBottom: 8}}>{l}</Text>
      ))}
    </ScrollView>
  );
}
