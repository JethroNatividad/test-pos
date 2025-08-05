import { Image } from "expo-image";
import { Button, Platform, StyleSheet } from "react-native";

import ParallaxScrollView from "@/components/ParallaxScrollView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useState } from "react";
import base64 from "react-native-base64";
import { BleManager, Device } from "react-native-ble-plx";

const manager = new BleManager();

export default function HomeScreen() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [connectedDevice, setConnectedDevice] = useState<Device | null>(null);

  const startScan = () => {
    setDevices([]);

    // Start scanning with no filters
    manager.startDeviceScan(null, null, (error, device) => {
      if (error) {
        console.error("Scan error:", error);
        return;
      }

      if (device && device.name) {
        // Avoid duplicates
        setDevices((prev) => {
          const exists = prev.find((d) => d.id === device.id);
          return exists ? prev : [...prev, device];
        });

        console.log("Found device:", device.name);
      }
    });

    // Stop scan after 5 seconds
    setTimeout(() => {
      manager.stopDeviceScan();
      console.log("Scan stopped after 5 seconds");
    }, 5000);
  };

  const connectToDevice = async (device: Device) => {
    try {
      const connected = await device.connect();
      await connected.discoverAllServicesAndCharacteristics();
      setConnectedDevice(connected);
      console.log("Connected to:", connected.name);
    } catch (err) {
      console.error("Connection failed:", err);
    }
  };

  const sendPrintCommand = async () => {
    const SERVICE_UUID = "49535343-fe7d-4ae5-8fa9-9fafd205e455";
    const CHARACTERISTIC_UUID = "49535343-8841-43f4-a8d4-ecbe34729bb3";

    const escposCommand = "\x1B\x40Hello BLE Printer!\n"; // \x1B\x40 = ESC @ (reset)
    const message = base64.encode(escposCommand);

    try {
      await connectedDevice?.writeCharacteristicWithResponseForService(
        SERVICE_UUID,
        CHARACTERISTIC_UUID,
        message
      );
      console.log("✅ Print command sent");
    } catch (error) {
      console.error("❌ Error sending print command:", error);
    }
  };

  const discoverServicesAndCharacteristics = async (device: Device) => {
    try {
      // 1. Connect
      const connectedDevice = await device.connect();
      console.log("Connected to device:", connectedDevice.name);

      // 2. Discover services and characteristics
      const discoveredDevice =
        await connectedDevice.discoverAllServicesAndCharacteristics();

      // 3. Get all services
      const services = await discoveredDevice.services();

      for (const service of services) {
        console.log(`🔧 Service UUID: ${service.uuid}`);

        // 4. Get all characteristics for each service
        const characteristics = await service.characteristics();

        for (const characteristic of characteristics) {
          console.log(`    📄 Characteristic UUID: ${characteristic.uuid}`);
          console.log(
            `    ▶️ Is Writable With Response: ${characteristic.isWritableWithResponse}`
          );
          console.log(
            `    📝 Is Writable Without Response: ${characteristic.isWritableWithoutResponse}`
          );
          console.log(`    📤 Is Notifiable: ${characteristic.isNotifiable}`);
        }
      }
    } catch (err) {
      console.error("Error discovering services/characteristics:", err);
    }
  };

  const sendKickDrawerCommand = async () => {
    const SERVICE_UUID = "49535343-fe7d-4ae5-8fa9-9fafd205e455";
    const CHARACTERISTIC_UUID = "49535343-8841-43f4-a8d4-ecbe34729bb3";

    const openDrawerCommand = "\x1B\x70\x00\x19\xFA";
    const encoded = base64.encode(openDrawerCommand);

    try {
      await connectedDevice?.writeCharacteristicWithResponseForService(
        SERVICE_UUID,
        CHARACTERISTIC_UUID,
        encoded
      );
      console.log("🗃️ Cash drawer kicked open");
    } catch (err) {
      console.error("❌ Failed to kick drawer:", err);
    }
  };

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: "#A1CEDC", dark: "#1D3D47" }}
      headerImage={
        <Image
          source={require("@/assets/images/partial-react-logo.png")}
          style={styles.reactLogo}
        />
      }
    >
      <ThemedView style={styles.titleContainer}>
        <ThemedText>
          Connected to: {connectedDevice ? connectedDevice.name : "None"}
        </ThemedText>
      </ThemedView>
      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Devices</ThemedText>
        <Button
          title="Scan for Bluetooth Devices"
          onPress={startScan}
          disabled={Platform.OS === "web"}
        />

        {devices.length > 0 ? (
          devices.map((device) => (
            <ThemedView key={device.id}>
              <ThemedText type="default">
                {device.name || "Unnamed Device"} ({device.id})
              </ThemedText>
              <Button title="Connect" onPress={() => connectToDevice(device)} />
              <Button
                title="Discover Services"
                onPress={() => discoverServicesAndCharacteristics(device)}
              />
            </ThemedView>
          ))
        ) : (
          <ThemedText type="default">No devices found</ThemedText>
        )}
      </ThemedView>
      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Test</ThemedText>
        <Button
          title="Send Print Command"
          onPress={sendPrintCommand}
          disabled={!connectedDevice}
        />
        <Button
          title="Kick Cash Drawer"
          onPress={sendKickDrawerCommand}
          disabled={!connectedDevice}
        />
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepContainer: {
    gap: 8,
    marginBottom: 8,
  },
  reactLogo: {
    height: 178,
    width: 290,
    bottom: 0,
    left: 0,
    position: "absolute",
  },
});
