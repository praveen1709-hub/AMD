import serial
import serial.tools.list_ports
import threading
import queue
import time
from typing import Optional
import os
from dotenv import load_dotenv

# ✅ ADDED
from app.utils.log_store import add_log

load_dotenv()


class UARTCommunication:
    """UART communication handler for C firmware"""
    def __init__(self):
        self.port = os.getenv("UART_PORT", "/dev/ttyUSB0")
        self.baudrate = int(os.getenv("UART_BAUDRATE", 115200))
        self.timeout = int(os.getenv("UART_TIMEOUT", 2))
        self.bytesize = int(os.getenv("UART_BYTESIZE", 8))
        self.parity = os.getenv("UART_PARITY", "N")
        self.stopbits = float(os.getenv("UART_STOPBITS", 1))
        self.serial_conn: Optional[serial.Serial] = None
        self.response_queue = queue.Queue()
        self.running = False
        self.read_thread: Optional[threading.Thread] = None
        self.connected = False

        self.rpi_ip = os.getenv("RPI_IP", "192.168.1.100")
        self.rpi_mac = os.getenv("RPI_MAC", "AA:BB:CC:DD:EE:FF")
        self.rpi_status = os.getenv("RPI_STATUS", "online")

        self.parity_map = {
            'N': serial.PARITY_NONE,
            'E': serial.PARITY_EVEN,
            'O': serial.PARITY_ODD
        }

    def list_available_ports(self) -> list:
        try:
            ports = serial.tools.list_ports.comports()
            return [{"port": port.device, "description": port.description} for port in ports]
        except Exception as e:
            return [{"error": str(e)}]

    def connect(self) -> bool:
        try:
            self.serial_conn = serial.Serial(
                port=self.port,
                baudrate=self.baudrate,
                timeout=self.timeout,
                write_timeout=self.timeout,
                bytesize=self.bytesize,
                parity=self.parity_map.get(self.parity, serial.PARITY_NONE),
                stopbits=self.stopbits
            )

            if self.serial_conn.is_open:
                self.connected = True
                self.running = True

                self.read_thread = threading.Thread(target=self._read_loop, daemon=True)
                self.read_thread.start()

                msg = f"[UART] Connected to {self.port} @ {self.baudrate} baud"
                print(msg)
                add_log(msg)   # ✅ ADDED

                return True
            return False

        except serial.SerialException as e:
            msg = f"[UART] Connection failed: {e}"
            print(msg)
            add_log(msg)   # ✅ ADDED
            return False

        except Exception as e:
            msg = f"[UART] Unexpected error: {e}"
            print(msg)
            add_log(msg)   # ✅ ADDED
            return False

    def _read_loop(self):
        buffer = ""
        while self.running and self.serial_conn and self.serial_conn.is_open:
            try:
                if self.serial_conn.in_waiting > 0:
                    raw_data = self.serial_conn.read(self.serial_conn.in_waiting)

                    try:
                        data = raw_data.decode('utf-8', errors='ignore')
                        buffer += data

                        while '\n' in buffer:
                            line, buffer = buffer.split('\n', 1)
                            line = line.strip()
                            if line:
                                self.response_queue.put(line)

                                msg = f"[UART] Received ← {line}"
                                print(msg)
                                add_log(msg)   # ✅ ADDED

                    except UnicodeDecodeError:
                        msg = f"[UART] Raw binary data: {raw_data.hex()}"
                        print(msg)
                        add_log(msg)   # ✅ ADDED

                time.sleep(0.01)

            except Exception as e:
                msg = f"[UART] Read error: {e}"
                print(msg)
                add_log(msg)   # ✅ ADDED
                time.sleep(0.1)

    def send_command(self, command: str, wait_response: bool = True, timeout: int = None) -> dict:

        if not self.connected or not self.serial_conn or not self.serial_conn.is_open:
            add_log("[UART] ERROR ← UART not connected")   # ✅ ADDED
            return {"success": False, "error": "UART not connected"}

        try:
            while not self.response_queue.empty():
                try:
                    self.response_queue.get_nowait()
                except queue.Empty:
                    break

            command_with_newline = f"{command}\n"
            bytes_sent = self.serial_conn.write(command_with_newline.encode('utf-8'))
            self.serial_conn.flush()

            msg = f"[UART] Sent → {command}"
            print(msg)
            add_log(msg)   # ✅ ADDED

            if not wait_response:
                return {"success": True, "message": "Command sent", "bytes_sent": bytes_sent}

            timeout_value = timeout or self.timeout

            response = self.response_queue.get(timeout=timeout_value)

            return {"success": True, "response": response, "raw_command": command}

        except queue.Empty:
            error_msg = f"[UART] ERROR ← No response (timeout: {timeout_value}s)"
            add_log(error_msg)   # ✅ ADDED
            return {"success": False, "error": error_msg}

        except serial.SerialTimeoutException:
            error_msg = "[UART] ERROR ← UART write timeout"
            add_log(error_msg)   # ✅ ADDED
            return {"success": False, "error": error_msg}

        except Exception as e:
            add_log(f"[UART] ERROR ← {str(e)}")   # ✅ ADDED
            return {"success": False, "error": str(e)}

    def disconnect(self):
        self.running = False

        if self.read_thread and self.read_thread.is_alive():
            self.read_thread.join(timeout=2)

        if self.serial_conn and self.serial_conn.is_open:
            self.serial_conn.close()

        self.connected = False

        msg = "[UART] Disconnected"
        print(msg)
        add_log(msg)   # ✅ ADDED

    def is_connected(self) -> bool:
        return self.connected and self.serial_conn and self.serial_conn.is_open


# ================================================================
# SIMULATION MODE
# ================================================================

class UARTSimulation:

    def __init__(self):
        self.connected = False
        self.rpi_ip = os.getenv("RPI_IP", "192.168.1.100")
        self.rpi_mac = os.getenv("RPI_MAC", "AA:BB:CC:DD:EE:FF")
        self.rpi_status = os.getenv("RPI_STATUS", "online")

    def connect(self) -> bool:
        self.connected = True
        msg = "[SIM] UART Simulation Connected"
        print(msg)
        add_log(msg)   # ✅ ADDED
        return True

    def send_command(self, command: str, wait_response: bool = True, timeout: int = None) -> dict:
        msg = f"[SIM] TX → {command}"
        print(msg)
        add_log(msg)   # ✅ ADDED

        if not wait_response:
            return {"success": True}

        return {"success": True, "response": "OK:1;"}

    def disconnect(self):
        self.connected = False
        msg = "[SIM] UART Simulation Disconnected"
        print(msg)
        add_log(msg)   # ✅ ADDED

    def is_connected(self) -> bool:
        return self.connected


# ================================================================
# FACTORY
# ================================================================

def get_uart_interface():
    comm_mode = os.getenv("COMM_MODE", "simulation").lower()

    if comm_mode == "simulation":
        return UARTSimulation()
    elif comm_mode == "uart":
        return UARTCommunication()
    else:
        return UARTSimulation()


uart = get_uart_interface()