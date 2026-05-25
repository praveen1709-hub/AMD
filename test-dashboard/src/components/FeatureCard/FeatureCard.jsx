import React from 'react';
import { useDashboard } from '../../context/DashboardContext';
import { useCommand } from '../../hooks/useCommand';
import StatusIndicator from '../StatusIndicator/StatusIndicator';
import SelectControl from '../Controls/SelectControl';
import ToggleControl from '../Controls/ToggleControl';
import ButtonControl from '../Controls/ButtonControl';
import InfoDisplayControl from '../Controls/InfoDisplayControl';
import './FeatureCard.css';
 
function FeatureCard({ feature, moduleStatus }) {
  const {
    featureStatus,
    setFeatureStatus,
    toggleState,
    setToggleState,
    addLog
  } = useDashboard();
 
  const { sendCommand } = useCommand();
 
  const [selectValues, setSelectValues] = React.useState({});
  const [dynamicValues, setDynamicValues] = React.useState({});
  const [infoData, setInfoData] = React.useState({
    ip: '',
    mac: ''
  });
 
  const status = featureStatus[feature.id];
  const isOffline = moduleStatus === 'offline';
 
  const getSelectedTarget = React.useCallback(() => {
    const selectControl = feature.controls.find((c) => c.type === 'select');
    if (selectControl && selectValues[selectControl.id]) {
      return selectValues[selectControl.id];
    }
    return selectControl ? selectControl.options[0] : null;
  }, [feature.controls, selectValues]);
 
  const isStepperCard = feature.id === 'camera_stepper';
  const selectedTarget = getSelectedTarget();
 
  const handleButtonClick = async (action) => {
    // =========================================================
    // COPY BUTTON
    // =========================================================
    if (action.includes('_copy_')) {
      const text = action.includes('_copy_ip') ? infoData.ip : infoData.mac;
 
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text || '');
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = text || '';
          textarea.style.position = 'fixed';
          textarea.style.left = '-9999px';
          textarea.style.top = '0';
          document.body.appendChild(textarea);
          textarea.focus();
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
        }
 
        addLog(`Copied ${action.includes('_copy_ip') ? 'IP' : 'MAC'}`, 'ok');
      } catch (err) {
        console.error('Copy failed:', err);
        addLog('Copy failed', 'err');
      }
 
      return;
    }
 
    // =========================================================
    // VALIDATE DYNAMIC INPUTS
    // =========================================================
    const dynamicControl = feature.controls.find((c) => c.type === 'dynamic');
    if (dynamicControl) {
      const target = getSelectedTarget();
      const fields = target
        ? (dynamicControl.fields[target] || dynamicControl.fields.default || [])
        : [];
 
      if (fields.length > 0) {
        const currentDynamicValues = dynamicValues[dynamicControl.id] || {};
 
        for (const field of fields) {
          const fieldValue = currentDynamicValues[field.id];
 
          if (!fieldValue || fieldValue === '') {
            alert(`Please enter ${field.label}`);
            return;
          }
 
          if (field.type === 'number') {
            const numValue = parseFloat(fieldValue);
 
            if (Number.isNaN(numValue)) {
              alert(`${field.label} must be a valid number`);
              return;
            }
 
            if (field.min !== undefined && numValue < field.min) {
              alert(`${field.label} must be greater than or equal to ${field.min}`);
              return;
            }
 
            if (field.max !== undefined && numValue > field.max) {
              alert(`${field.label} must be less than or equal to ${field.max}`);
              return;
            }
          }
        }
      }
    }
 
    const params = { ...selectValues, ...dynamicValues };
    setFeatureStatus(feature.id, 'running');
 
    // =========================================================
    // RPI / STM REFRESH (API BASED)
    // =========================================================
    if (action === 'module1_refresh' || action === 'module2_refresh') {
      try {
        const API_HOST = window.location.hostname || 'localhost';
        const url = `http://${API_HOST}:8000/api/host/rpi/info`;
 
        addLog(`TX → GET ${url}`, 'info');
 
        const res = await fetch(url);
        const data = await res.json();
 
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'API failed');
        }
 
        addLog(
          `RX ← IP: ${data.rpi_ip || 'N/A'}, MAC: ${data.rpi_mac || 'N/A'}`,
          'ok'
        );
 
        setInfoData({
          ip: data.rpi_ip || 'N/A',
          mac: data.rpi_mac || 'N/A'
        });
 
        setFeatureStatus(feature.id, 'pass');
      } catch (err) {
        console.error('Refresh failed:', err);
        addLog(`RX ← ${err.message}`, 'err');
 
        setInfoData({
          ip: 'N/A',
          mac: 'N/A'
        });
 
        setFeatureStatus(feature.id, 'fail');
      }
 
      return;
    }
 
    // =========================================================
    // NORMAL COMMAND FLOW
    // =========================================================
    const res = await sendCommand(action, params);
    setFeatureStatus(feature.id, res.ok ? 'pass' : 'fail');
  };
 
  const handleToggleButtonClick = async (button) => {
    const currentState = toggleState[button.stateKey] || false;
    const actionToSend = currentState ? button.activeAction : button.action;
 
    setFeatureStatus(feature.id, 'running');
 
    const res = await sendCommand(actionToSend);
 
    if (res.ok) {
      setToggleState(button.stateKey, !currentState);
      setFeatureStatus(feature.id, 'pass');
    } else {
      setFeatureStatus(feature.id, 'fail');
    }
  };
 
  const handleToggle = async (controlId, actionOn, actionOff) => {
    const currentState = toggleState[controlId] || false;
    const newState = !currentState;
    const action = newState ? actionOn : actionOff;
 
    setFeatureStatus(feature.id, 'running');
 
    const res = await sendCommand(action);
 
    if (res.ok) {
      setToggleState(controlId, newState);
      setFeatureStatus(feature.id, 'pass');
    } else {
      setFeatureStatus(feature.id, 'fail');
    }
  };
 
  const handleSelectChange = (controlId, value) => {
    setSelectValues((prev) => ({
      ...prev,
      [controlId]: value
    }));
  };
 
  const handleDynamicChange = (controlId, fieldId, value) => {
    setDynamicValues((prev) => ({
      ...prev,
      [controlId]: {
        ...(prev[controlId] || {}),
        [fieldId]: value
      }
    }));
  };
 
  const selectControls = feature.controls.filter((c) => c.type === 'select');
  const dynamicControls = feature.controls.filter((c) => c.type === 'dynamic');
  const infoControls = feature.controls.filter((c) => c.type === 'info');
  const toggleControls = feature.controls.filter((c) => c.type === 'toggle');
  const buttonControls = feature.controls.filter((c) => c.type === 'buttons');
 
  return (
    <div className="feature-card">
      <div className="feature-title">{feature.title}</div>
      <div className="feature-desc">{feature.desc}</div>
 
      {/* STATUS + INLINE DYNAMIC INPUTS */}
      {!isStepperCard && (
        <div className="f-status-row">
          <StatusIndicator status={status} />
 
          {dynamicControls.map((dc) => {
            const targetFields = selectedTarget
              ? (dc.fields[selectedTarget] || dc.fields.default || [])
              : [];
 
            return (
              <div key={dc.id} className="dynamic-input-inline">
                {targetFields.map((field) => {
                  const currentValues = dynamicValues[dc.id] || {};
 
                  return (
                    <div key={field.id} className="input-group-inline">
                      <input
                        type={field.type === 'number' ? 'number' : 'text'}
                        className="param-input-inline"
                        min={field.min}
                        max={field.max}
                        placeholder={field.placeholder}
                        value={currentValues[field.id] || ''}
                        onChange={(e) =>
                          handleDynamicChange(dc.id, field.id, e.target.value)
                        }
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
 
      {/* STEPPER CARD LAYOUT */}
      {isStepperCard && (
        <>
          <div className="f-status-row">
            <StatusIndicator status={status} />
          </div>
 
          {dynamicControls.map((dc) => {
            const targetFields = dc.fields.default || [];
 
            return (
              <div key={dc.id} className="dynamic-inputs-block">
                {targetFields.map((field) => {
                  const currentValues = dynamicValues[dc.id] || {};
 
                  return (
                    <div key={field.id} className="input-group-inline">
                      <input
                        type={field.type === 'number' ? 'number' : 'text'}
                        className="param-input-inline"
                        min={field.min}
                        max={field.max}
                        placeholder={field.placeholder}
                        value={currentValues[field.id] || ''}
                        onChange={(e) =>
                          handleDynamicChange(dc.id, field.id, e.target.value)
                        }
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </>
      )}
 
      {/* SELECT CONTROLS */}
      {selectControls.map((sc) => (
        <SelectControl
          key={sc.id}
          control={sc}
          value={selectValues[sc.id] || sc.options[0]}
          onChange={handleSelectChange}
        />
      ))}
 
      {/* INFO CONTROLS */}
      {infoControls.map((ic) => (
        <InfoDisplayControl
          key={ic.id}
          control={ic}
          featureId={feature.id}
          values={infoData}
        />
      ))}
 
      {/* TOGGLE CONTROLS */}
      {toggleControls.map((tc) => (
        <ToggleControl
          key={tc.id}
          control={tc}
          isOn={toggleState[tc.id] || false}
          onToggle={handleToggle}
        />
      ))}
 
      {/* BUTTON CONTROLS */}
      {buttonControls.map((bc, index) => (
        <ButtonControl
          key={`buttons-${index}`}
          items={bc.items}
          onButtonClick={handleButtonClick}
          onToggleButtonClick={handleToggleButtonClick}
          toggleState={toggleState}
          disabled={isOffline}
        />
      ))}
    </div>
  );
}
 
export default FeatureCard;