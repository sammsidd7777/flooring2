import { useRef, useState } from 'react';
import { ArrowUpRight, Plus, RotateCcw, Trash2 } from 'lucide-react';

type Unit = 'ft' | 'm';
type Dimension = 'length' | 'width';

interface Room {
  id: number;
  length: string;
  width: string;
}

const squareFeetPerSquareMeter = 10.7639104167;
const feetPerMeter = 3.280839895;

function parseDimension(value: string) {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function formatArea(value: number) {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(value);
}

function convertDimension(value: string, from: Unit, to: Unit) {
  const parsed = parseDimension(value);
  if (parsed === null) return value;
  const converted = from === 'ft' ? parsed / feetPerMeter : parsed * feetPerMeter;
  return String(Number(converted.toFixed(4)));
}

export function CarpetAreaCalculator() {
  const nextRoomId = useRef(2);
  const [rooms, setRooms] = useState<Room[]>([{ id: 1, length: '', width: '' }]);
  const [unit, setUnit] = useState<Unit>('ft');
  const [wastage, setWastage] = useState(0);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const measurements = rooms.map((room) => ({
    room,
    length: parseDimension(room.length),
    width: parseDimension(room.width),
  }));
  const allRoomsValid = measurements.every(({ length, width }) => length !== null && width !== null);
  const enteredAreas = measurements.map(({ length, width }) =>
    length !== null && width !== null ? length * width : 0,
  );
  const rawTotal = enteredAreas.reduce((total, area) => total + area, 0);
  const totalIsFinite = Number.isFinite(rawTotal);
  const canCalculate = allRoomsValid && totalIsFinite && rawTotal > 0;
  const totalSquareFeet = canCalculate
    ? unit === 'ft'
      ? rawTotal
      : rawTotal * squareFeetPerSquareMeter
    : null;
  const totalSquareMeters = totalSquareFeet === null ? null : totalSquareFeet / squareFeetPerSquareMeter;
  const estimatedSquareFeet =
    totalSquareFeet === null ? null : totalSquareFeet * (1 + wastage / 100);
  const estimatedSquareMeters =
    totalSquareMeters === null ? null : totalSquareMeters * (1 + wastage / 100);
  const unitLabel = unit === 'ft' ? 'ft' : 'm';

  const updateRoom = (roomId: number, dimension: Dimension, value: string) => {
    setRooms((current) =>
      current.map((room) => (room.id === roomId ? { ...room, [dimension]: value } : room)),
    );
  };

  const addRoom = () => {
    const id = nextRoomId.current;
    nextRoomId.current += 1;
    setRooms((current) => [...current, { id, length: '', width: '' }]);
  };

  const removeRoom = (roomId: number) => {
    setRooms((current) => current.filter((room) => room.id !== roomId));
    setTouched((current) => {
      const next = { ...current };
      delete next[`${roomId}-length`];
      delete next[`${roomId}-width`];
      return next;
    });
  };

  const changeUnit = (nextUnit: Unit) => {
    if (nextUnit !== unit) {
      setRooms((current) =>
        current.map((room) => ({
          ...room,
          length: convertDimension(room.length, unit, nextUnit),
          width: convertDimension(room.width, unit, nextUnit),
        })),
      );
      setUnit(nextUnit);
    }
  };

  const reset = () => {
    setRooms([{ id: 1, length: '', width: '' }]);
    setUnit('ft');
    setWastage(0);
    setTouched({});
    nextRoomId.current = 2;
  };

  const requestEstimate = () => {
    if (!canCalculate || totalSquareFeet === null || totalSquareMeters === null) return;

    const roomDetails = measurements
      .map(
        ({ room }, index) =>
          `Room ${index + 1}: ${room.length} ${unitLabel} × ${room.width} ${unitLabel} = ${formatArea(enteredAreas[index])} sq ${unit === 'ft' ? 'ft' : 'm'}`,
      )
      .join('\n');
    const message = [
      'Hello, I would like to request a carpet installation estimate.',
      roomDetails,
      `Total area: ${formatArea(totalSquareFeet)} sq ft (${formatArea(totalSquareMeters)} sq m)`,
      `Wastage allowance: ${wastage}%`,
      `Estimated carpet quantity: ${formatArea(estimatedSquareFeet ?? 0)} sq ft (${formatArea(estimatedSquareMeters ?? 0)} sq m)`,
    ].join('\n');

    window.open(
      `https://wa.me/919319106111?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  const getError = (value: string, label: string) => {
    if (!value.trim()) return `${label} is required.`;
    if (parseDimension(value) === null) return `${label} must be a number greater than zero.`;
    return '';
  };

  return (
    <section className="section area-calculator" id="area-calculator" aria-labelledby="calculator-title">
      <div className="section-shell area-calculator__layout">
        <div className="area-calculator__intro">
          <p className="eyebrow">Plan with confidence</p>
          <h2 id="calculator-title">A little measuring goes a long way.</h2>
          <p>
            Add each room to estimate the carpet area you need. We’ll help with the final measurements
            and installation details.
          </p>
          <span className="area-calculator__note">A quick planning estimate, not a final site measurement.</span>
        </div>

        <div className="area-calculator__panel">
          <div className="calculator-toolbar">
            <label className="calculator-unit">
              <span>Measurements in</span>
              <select
                aria-label="Measurement unit"
                value={unit}
                onChange={(event) =>
                  changeUnit(event.currentTarget.value === 'm' ? 'm' : 'ft')
                }
              >
                <option value="ft">Feet</option>
                <option value="m">Meters</option>
              </select>
            </label>
            <button className="calculator-reset" type="button" onClick={reset}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div className="calculator-rooms">
            {rooms.map((room, index) => (
              <fieldset className="calculator-room" key={room.id}>
                <legend>
                  <span>Room {String(index + 1).padStart(2, '0')}</span>
                  {rooms.length > 1 && (
                    <button
                      className="calculator-remove"
                      type="button"
                      onClick={() => removeRoom(room.id)}
                      aria-label={`Remove room ${index + 1}`}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  )}
                </legend>
                <div className="calculator-room__fields">
                  {(['length', 'width'] as const).map((dimension) => {
                    const id = `${room.id}-${dimension}`;
                    const label = dimension === 'length' ? 'Length' : 'Width';
                    const error = getError(room[dimension], label);

                    return (
                      <label className="calculator-field" key={dimension} htmlFor={id}>
                        <span>{label} <small>({unitLabel})</small></span>
                        <input
                          id={id}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          value={room[dimension]}
                          onChange={(event) => updateRoom(room.id, dimension, event.currentTarget.value)}
                          onBlur={() => setTouched((current) => ({ ...current, [id]: true }))}
                          aria-invalid={Boolean(touched[id] && error)}
                          aria-describedby={touched[id] && error ? `${id}-error` : undefined}
                          placeholder="e.g. 12"
                        />
                        {touched[id] && error && (
                          <span className="calculator-field__error" id={`${id}-error`} role="alert">
                            {error}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <button className="calculator-add-room" type="button" onClick={addRoom}>
            <Plus size={15} /> Add another room
          </button>

          <div className="calculator-wastage">
            <span>Wastage allowance</span>
            <div className="calculator-wastage__options" role="group" aria-label="Wastage allowance">
              {[0, 5, 10, 15].map((percentage) => (
                <button
                  type="button"
                  className={wastage === percentage ? 'is-selected' : ''}
                  key={percentage}
                  onClick={() => setWastage(percentage)}
                  aria-pressed={wastage === percentage}
                >
                  {percentage === 0 ? 'None' : `${percentage}%`}
                </button>
              ))}
            </div>
          </div>

          <div className="calculator-results" aria-live="polite">
            <div className="calculator-results__heading">
              <span>Estimated area</span>
              <span>{rooms.length} {rooms.length === 1 ? 'room' : 'rooms'}</span>
            </div>
            <div className="calculator-results__totals">
              <div>
                <strong>{totalSquareFeet === null ? '—' : formatArea(totalSquareFeet)}</strong>
                <span>sq ft</span>
              </div>
              <div>
                <strong>{totalSquareMeters === null ? '—' : formatArea(totalSquareMeters)}</strong>
                <span>sq m</span>
              </div>
            </div>
            <div className="calculator-results__quantity">
              <span>Estimated carpet quantity{wastage ? ` · includes ${wastage}% allowance` : ''}</span>
              <strong>
                {estimatedSquareFeet === null || estimatedSquareMeters === null
                  ? 'Enter valid dimensions'
                  : `${formatArea(estimatedSquareFeet)} sq ft · ${formatArea(estimatedSquareMeters)} sq m`}
              </strong>
            </div>
          </div>

          {!totalIsFinite && (
            <p className="calculator-summary-error" role="alert">
              These measurements are too large to calculate. Please check the room dimensions.
            </p>
          )}

          <button
            className="button button--dark calculator-request"
            type="button"
            onClick={requestEstimate}
            disabled={!canCalculate}
          >
            Request an installation estimate <ArrowUpRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
