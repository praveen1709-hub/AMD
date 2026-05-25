import { useCallback } from 'react';
import { useDashboard } from '../context/DashboardContext';
 
const API_HOST = window.location.hostname || 'localhost';
const API_BASE = `http://${API_HOST}:8000/api`;
const SEND_COMMAND_URL = `${API_BASE}/send-command`;
 
async function callBackend(command) {
  try {
    const response = await fetch(SEND_COMMAND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command }),
    });
 
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
 
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Backend error:', error);
    return { success: false, error: error.message };
  }
}
 
function buildCommand(action, params) {
  const target =
    params.power_target ||
    params.pstat_target ||
    params.lid_target ||
    params.isp_lid_target ||
    'Laptop OEM';
 
  const p =
    params.power_params ||
    params.lid_params ||
    params.isp_lid_params ||
    params.stepper_params ||
    params.rgb_params ||
    params.bt_name_params ||
    params.combo_params ||
    {};
 
  const commands = {
    // POWER
    power_on: () => {
      if (target === 'Laptop OEM') return `PWR_ON_LT:${p.angle || 45},${p.time || 5};`;
      if (target === 'Desktop') return `PWR_ON_DT:${p.time || 5};`;
      return `PWR_ON_CRB:${p.time || 5};`;
    },
    power_off: () => {
      if (target === 'Laptop OEM') return `PWR_OFF_LT:${p.angle || 45},${p.time || 5};`;
      if (target === 'Desktop') return `PWR_OFF_DT:${p.time || 5};`;
      return `PWR_OFF_CRB:${p.time || 5};`;
    },
    power_restart: () => {
      if (target === 'Laptop OEM') return `PWR_RST_LT:${p.angle || 45},${p.time || 5},1,${p.time || 5};`;
      if (target === 'Desktop') return `PWR_RST_DT:${p.time || 16};`;
      return `PWR_RST_CRB:${p.time || 14};`;
    },
    power_read_status: () => {
      if (target === 'Laptop OEM') return 'PWR_STATUS_LT;';
      if (target === 'Desktop') return 'PWR_STATUS_DT;';
      return 'PWR_STATUS_CRB;';
    },
    ac_on: () => 'PWR_ON_AC;',
    ac_off: () => 'PWR_OFF_AC;',
    ac_read_status: () => 'PWR_STATUS_AC;',
 
    // DISPLAY
    disp_hotplug: () => `HOTPLUG_${params.hp_port || 'DP'}_${params.hp_number || '1'};`,
    disp_unplug: () => `UNPLUG_${params.hp_port || 'DP'}_${params.hp_number || '1'};`,
    check_plug_status: () => `PLUG_STATUS_${params.plug_status_port || 'DP_1'};`,
    sense_rgb: () => 'READ_DISP_PROP;',
    sense_ctemp: () => 'READ_DISP_PROP;',
    sense_lum: () => 'READ_DISP_PROP;',
    sense_all: () => 'READ_DISP_PROP;',
    lid_open: () => target === 'Laptop OEM' ? `LID_OPEN_LT:${p.angle || 45};` : 'LID_OPEN_CRB;',
    lid_close: () => target === 'Laptop OEM' ? `LID_CLOSE_LT:${p.angle || 50},${p.time || 170};` : 'LID_CLOSE_CRB;',
    lid_read_status: () => 'READ_DISP_PROP;',
 
    // ISP / CAMERA
    stepper_cw: () => `STEPPER_MOVE:CW,${p.steps || 1024},${p.speed || 100};`,
    stepper_ccw: () => `STEPPER_MOVE:CCW,${p.steps || 1024},${p.speed || 100};`,
    stepper_stop: () => 'STEPPER_STOP;',
    rgb_set: () => `RGB_SET:${params.led_id || '1'},${p.r || 255},${p.g || 255},${p.b || 255};`,
    rgb_off: () => `RGB_OFF:${params.led_id || '1'};`,
    ambient_read: () => 'LIGHT_READ;',
    isp_sense_rgb: () => 'READ_DISP_PROP;',
    isp_sense_ctemp: () => 'READ_DISP_PROP;',
    isp_sense_lum: () => 'READ_DISP_PROP;',
    isp_sense_all: () => 'READ_DISP_PROP;',
    isp_lid_open: () => target === 'Laptop OEM' ? `LID_OPEN_LT:${p.angle || 45};` : 'LID_OPEN_CRB;',
    isp_lid_close: () => target === 'Laptop OEM' ? `LID_CLOSE_LT:${p.angle || 50},${p.time || 170};` : 'LID_CLOSE_CRB;',
    isp_lid_read_status: () => 'READ_DISP_PROP;',
 
    // AUDIO
    audio_hotplug: () => `HOTPLUG_${params.audio_port || '3_5_MM'};`,
    audio_unplug: () => `UNPLUG_${params.audio_port || '3_5_MM'};`,
    bt_on: () => 'TURN_ON_BT;',
    bt_off: () => 'TURN_OFF_BT;',
    bt_pairing_mode: () => 'EN_BT_PARING_MODE;',
    bt_connect: () => 'BT_CONNECT;',
    bt_disconnect: () => 'BT_DISCONNECT;',
    bt_status: () => 'BT_CONNECTION_STATUS;',
    bt_change_name: () => `CHANGE_BT_NAME:${p.bt_name || 'PARADISE'};`,
    bt_vol_up: () => 'BT_AUDIO_UP;',
    bt_vol_down: () => 'BT_AUDIO_DOWN;',
    bt_mute: () => 'BT_AUDIO_MUTE;',
    bt_unmute: () => 'BT_AUDIO_UNMUTE;',
    bt_play: () => 'BT_PLAY;',
    bt_pause: () => 'BT_PAUSE;',
    bt_next: () => 'BT_NEXT;',
    bt_previous: () => 'BT_PREVIOUS;',
    spk_on: () => 'BT_AUDIO_UNMUTE;',
    spk_off: () => 'BT_AUDIO_MUTE;',
    spk_test: () => 'BT_PLAY;',
    dmic_on: () => 'BT_AUDIO_UNMUTE;',
    dmic_off: () => 'BT_AUDIO_MUTE;',
    dmic_record: () => 'BT_CONNECTION_STATUS;',
 
    // HOST
    check_module_status: () => `MODULE_STATUS:${params.module_number || '1'};`,
    module1_refresh: () => null,  // handled in FeatureCard API flow
    module2_refresh: () => null,  // handled in FeatureCard API flow
    module1_copy_ip: () => null,
    module1_copy_mac: () => null,
    module2_copy_ip: () => null,
    module2_copy_mac: () => null,
    pwron_with_delay: () => `PWRON_WITH_DELAY:${p.delay_time || 600};`,
    close_lid_pwron: () => 'CLOSE_LID_PWRON_SUT;',
    hotplug_all: () => 'HOTPLUG_ALL_PORTS;',
    unplug_all: () => 'UNPLUG_ALL_PORTS;',
  };
 
  const builder = commands[action];
  return builder ? builder() : null;
}
 
export function useCommand() {
  const { addLog } = useDashboard();
 
  const sendCommand = useCallback(async (action, params = {}) => {
    const command = buildCommand(action, params);
 
    if (!command) {
      if (action.includes('_copy_') || action.includes('_refresh')) {
        return { ok: true };
      }
 
      addLog(`Unknown action: ${action}`, 'warn');
      return { ok: false, error: 'Unknown action' };
    }
 
    addLog(`TX → ${command}`, 'info');
 
    const result = await callBackend(command);
 
    if (result.success) {
      const response = result.response || result.message || 'OK';
      addLog(`RX ← ${response}`, 'ok');
      return { ok: true, data: result };
    } else {
      const error = result.error || 'Unknown error';
      addLog(`RX ← ${error}`, 'err');
      return { ok: false, error };
    }
  }, [addLog]);
 
  return { sendCommand };
}