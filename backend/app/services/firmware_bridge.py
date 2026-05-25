from app.infrastructure.uart_comm import uart
from app.utils.protocol import UARTProtocol
import socket
import uuid
 
 
class FirmwareBridge:
    """Bridge between API and C firmware - ALL modules"""
 
    # =========================================================
    # CONNECTION
    # =========================================================
    @staticmethod
    def ensure_connection():
        if not uart.is_connected():
            uart.connect()
 
    @staticmethod
    def send_raw_command(command: str) -> dict:
        """Send any raw command string to hardware"""
        FirmwareBridge.ensure_connection()
 
        if not uart.is_connected():
            return {
                "success": True,
                "response": f"OK:{command}",
                "message": "Simulated"
            }
 
        result = uart.send_command(command, wait_response=True)
 
        if result.get("success"):
            return {
                "success": True,
                "response": result.get("response", "")
            }
 
        return result
 
    # =========================================================
    # REAL RPI NETWORK INFO (NO UART)
    # =========================================================
    def _get_real_rpi_ip(self):
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            s.close()
            return ip
        except Exception as e:
            print("IP fetch error:", e)
            return "Unavailable"
 
    def _get_real_rpi_mac(self):
        try:
            mac = ':'.join(
                f'{(uuid.getnode() >> i) & 0xff:02x}'
                for i in range(40, -1, -8)
            )
            return mac
        except Exception as e:
            print("MAC fetch error:", e)
            return "Unavailable"
 
    def get_rpi_ip(self):
        return {
            "success": True,
            "rpi_ip": self._get_real_rpi_ip()
        }
 
    def get_rpi_mac(self):
        return {
            "success": True,
            "rpi_mac": self._get_real_rpi_mac()
        }
 
    def get_rpi_info(self):
        return {
            "success": True,
            "rpi_ip": self._get_real_rpi_ip(),
            "rpi_mac": self._get_real_rpi_mac(),
            "stm_ip": "N/A",
            "stm_mac": "N/A"
        }
 
    def rpi_status(self):
        ip = self._get_real_rpi_ip()
        status = "online" if ip != "Unavailable" else "offline"
        return {
            "success": True,
            "type": "rpi_status",
            "status": status
        }
 
    # =========================================================
    # HOST SERVER COMMANDS (UART BASED)
    # =========================================================
    def host_control(self, device: str, action: str):
        device_map = {
            "System Server": "01",
            "Database Server": "02",
            "Application Server": "03",
            "Backup Server": "04"
        }
 
        action_map = {
            "on": "01",
            "off": "02",
            "restart": "03"
        }
 
        device_id = device_map.get(device, "00")
        action_id = action_map.get(action, "00")
 
        cmd = UARTProtocol.build_command(
            UARTProtocol.CMD_HOST_CONTROL,
            device_id,
            action_id
        )
        return self.send_raw_command(cmd)
 
    def host_status(self, device: str):
        device_map = {
            "System Server": "01",
            "Database Server": "02",
            "Application Server": "03",
            "Backup Server": "04"
        }
 
        device_id = device_map.get(device, "00")
 
        cmd = UARTProtocol.build_command(
            UARTProtocol.CMD_HOST_STATUS,
            device_id
        )
        return self.send_raw_command(cmd)
 
    def all_hosts_status(self):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_HOST_STATUS_ALL)
        return self.send_raw_command(cmd)
 
    # =========================================================
    # MODULE STATUS
    # =========================================================
    def module_status(self, module_num: int):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_MODULE_STATUS, module_num)
        return self.send_raw_command(cmd)
 
    # =========================================================
    # POWER COMMANDS
    # =========================================================
    def laptop_power_on(self, angle: float, time: float):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_ON_LT, angle, time)
        return self.send_raw_command(cmd)
 
    def laptop_power_off(self, angle: float, time: float):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_OFF_LT, angle, time)
        return self.send_raw_command(cmd)
 
    def laptop_restart(self, angle: float, time_on: float, wait: float, time_off: float):
        cmd = UARTProtocol.build_command(
            UARTProtocol.CMD_PWR_RST_LT, angle, time_on, wait, time_off
        )
        return self.send_raw_command(cmd)
 
    def laptop_status(self):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_STATUS_LT)
        return self.send_raw_command(cmd)
 
    def desktop_power_on(self, time: float):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_ON_DT, time)
        return self.send_raw_command(cmd)
 
    def desktop_power_off(self, time: float):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_OFF_DT, time)
        return self.send_raw_command(cmd)
 
    def desktop_restart(self, pulse_time: float):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_RST_DT, pulse_time)
        return self.send_raw_command(cmd)
 
    def desktop_status(self):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_STATUS_DT)
        return self.send_raw_command(cmd)
 
    def crb_power_on(self, time: float):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_ON_CRB, time)
        return self.send_raw_command(cmd)
 
    def crb_power_off(self, time: float):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_OFF_CRB, time)
        return self.send_raw_command(cmd)
 
    def crb_restart(self, pulse_time: float):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_RST_CRB, pulse_time)
        return self.send_raw_command(cmd)
 
    def crb_status(self):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_STATUS_CRB)
        return self.send_raw_command(cmd)
 
    def ac_on(self):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_ON_AC)
        return self.send_raw_command(cmd)
 
    def ac_off(self):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_OFF_AC)
        return self.send_raw_command(cmd)
 
    def ac_status(self):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_PWR_STATUS_AC)
        return self.send_raw_command(cmd)
 
    # =========================================================
    # DISPLAY COMMANDS
    # =========================================================
    def hotplug(self, port: str, number: int):
        port_upper = port.upper()
        cmd_map = {
            "DP": {1: UARTProtocol.CMD_HOTPLUG_DP_1, 2: UARTProtocol.CMD_HOTPLUG_DP_2},
            "HDMI": {1: UARTProtocol.CMD_HOTPLUG_HDMI_1, 2: UARTProtocol.CMD_HOTPLUG_HDMI_2},
            "USB4": {1: UARTProtocol.CMD_HOTPLUG_USB4_1, 2: UARTProtocol.CMD_HOTPLUG_USB4_2},
        }
        cmd = UARTProtocol.build_command(cmd_map[port_upper][number])
        return self.send_raw_command(cmd)
 
    def unplug(self, port: str, number: int):
        port_upper = port.upper()
        cmd_map = {
            "DP": {1: UARTProtocol.CMD_UNPLUG_DP_1, 2: UARTProtocol.CMD_UNPLUG_DP_2},
            "HDMI": {1: UARTProtocol.CMD_UNPLUG_HDMI_1, 2: UARTProtocol.CMD_UNPLUG_HDMI_2},
            "USB4": {1: UARTProtocol.CMD_UNPLUG_USB4_1, 2: UARTProtocol.CMD_UNPLUG_USB4_2},
        }
        cmd = UARTProtocol.build_command(cmd_map[port_upper][number])
        return self.send_raw_command(cmd)
 
    # =========================================================
    # ISP / CAMERA COMMANDS
    # =========================================================
    def rgb_set(self, led_id: int, r: int, g: int, b: int):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_RGB_SET, led_id, r, g, b)
        return self.send_raw_command(cmd)
 
    def rgb_off(self, led_id: int):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_RGB_OFF, led_id)
        return self.send_raw_command(cmd)
 
    def stepper_move(self, direction: str, steps: int, speed_ms: int):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_STEPPER_MOVE, direction, steps, speed_ms)
        return self.send_raw_command(cmd)
 
    def stepper_stop(self):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_STEPPER_STOP)
        return self.send_raw_command(cmd)
 
    def light_read(self):
        cmd = UARTProtocol.build_command(UARTProtocol.CMD_LIGHT_READ)
        return self.send_raw_command(cmd)
 
 
# Singleton instance
bridge = FirmwareBridge()