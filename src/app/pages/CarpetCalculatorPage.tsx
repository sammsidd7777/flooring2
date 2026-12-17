import { useState, type FormEvent } from 'react';
import { ArrowRight, RotateCcw, Ruler } from 'lucide-react';
import { Link } from 'react-router';
import { carpetCatalog } from '../../data/carpetCatalog';

type Unit = 'ft' | 'm';

interface Calculation {
  roomSqFt: number;
  roomSqM: number;
  recommendedSqFt: number;
  recommendedSqM: number;
}

const SQ_FEET_PER_SQ_METER = 10.7639104167;
const FEET_PER_METER = 3.280839895;

function parsePositiveNumber(value: string) {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function getPriceBounds(priceRange: string) {
  const matches = priceRange.match(/₹\s*([\d,]+(?:\.\d+)?)/g) ?? [];
  const prices = matches
    .map((match) => Number(match.replace(/[₹,\s]/g, '')))
    .filter((price) => Number.isFinite(price) && price >= 0);

  if (prices.length === 0) return null;
  return { min: prices[0], max: prices[prices.length - 1] };
}

function formatArea(value: number) {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(value);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function CarpetCalculatorPage() {
  const defaultCarpetId = String(carpetCatalog[0]?.id ?? '');
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [unit, setUnit] = useState<Unit>('ft');
  const [wastage, setWastage] = useState(10);
  const [selectedCarpetId, setSelectedCarpetId] = useState(defaultCarpetId);
  const [calculation, setCalculation] = useState<Calculation | null>(null);
  const [hasAttemptedCalculation, setHasAttemptedCalculation] = useState(false);
  const [calculationError, setCalculationError] = useState('');

  const selectedCarpet = carpetCatalog.find(
    (carpet) => String(carpet.id) === selectedCarpetId,
  );
  const priceBounds = selectedCarpet ? getPriceBounds(selectedCarpet.priceRange) : null;
  const estimatedPriceMin =
    calculation && priceBounds
      ? calculation.recommendedSqFt * priceBounds.min
      : null;
  const estimatedPriceMax =
    calculation && priceBounds
      ? calculation.recommendedSqFt * priceBounds.max
      : null;
  const canShowEstimatedPrice =
    estimatedPriceMin !== null &&
    estimatedPriceMax !== null &&
    Number.isFinite(estimatedPriceMin) &&
    Number.isFinite(estimatedPriceMax);

  const getDimensionError = (value: string, label: string) => {
    if (!value.trim()) return `Enter the room ${label.toLowerCase()}.`;
    if (parsePositiveNumber(value) === null) {
      return `${label} must be a number greater than zero.`;
    }
    return '';
  };

  const handleCalculate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHasAttemptedCalculation(true);
    setCalculationError('');

    const lengthError = getDimensionError(length, 'Length');
    const widthError = getDimensionError(width, 'Width');
    const parsedLength = parsePositiveNumber(length);
    const parsedWidth = parsePositiveNumber(width);

    if (lengthError || widthError || parsedLength === null || parsedWidth === null) {
      setCalculation(null);
      return;
    }

    const areaSqFt =
      unit === 'ft'
        ? parsedLength * parsedWidth
        : (parsedLength * parsedWidth) * SQ_FEET_PER_SQ_METER;
    const areaSqM = areaSqFt / SQ_FEET_PER_SQ_METER;
    const recommendedSqFt = areaSqFt * (1 + wastage / 100);
    const recommendedSqM = recommendedSqFt / SQ_FEET_PER_SQ_METER;

    if (![areaSqFt, areaSqM, recommendedSqFt, recommendedSqM].every(Number.isFinite)) {
      setCalculation(null);
      setCalculationError('Those dimensions are too large to calculate. Please check the values.');
      return;
    }

    setCalculation({
      roomSqFt: areaSqFt,
      roomSqM: areaSqM,
      recommendedSqFt,
      recommendedSqM,
    });
  };

  const handleUnitChange = (nextUnit: Unit) => {
    if (nextUnit === unit) return;
    const conversion = unit === 'ft' ? 1 / FEET_PER_METER : FEET_PER_METER;
    const convert = (value: string) => {
      const parsed = parsePositiveNumber(value);
      return parsed === null ? value : String(Number((parsed * conversion).toFixed(4)));
    };

    setLength(convert(length));
    setWidth(convert(width));
    setUnit(nextUnit);
    setCalculation(null);
    setCalculationError('');
  };

  const handleReset = () => {
    setLength('');
    setWidth('');
    setUnit('ft');
    setWastage(10);
    setSelectedCarpetId(defaultCarpetId);
    setCalculation(null);
    setHasAttemptedCalculation(false);
    setCalculationError('');
  };

  const lengthError = getDimensionError(length, 'Length');
  const widthError = getDimensionError(width, 'Width');

  return (
    <main className="carpet-calculator-page">
      <section className="calculator-page-hero">
        <div className="section-shell calculator-page-hero__inner">
          <div>
            <p className="eyebrow">Krishna Enterprises · Planning Studio</p>
            <h1>Measure once. Choose with confidence.</h1>
          </div>
          <p>
            Estimate your room area, add a practical carpet allowance, and view an indicative
            material cost from our current carpet collection.
          </p>
        </div>
      </section>

      <section className="calculator-page-section">
        <div className="section-shell calculator-page-layout">
          <div className="calculator-page-intro">
            <p className="eyebrow">Carpet area calculator</p>
            <h2>Plan the right amount for your room.</h2>
            <p>
              Enter one room’s measurements and choose a carpet to see an area estimate with
              wastage and available price guidance. Final quantities are confirmed after a site
              measurement.
            </p>
            <Link to="/collections" className="text-link">
              Explore Carpet Collections <ArrowRight size={16} />
            </Link>
            <div className="calculator-page-note">
              <Ruler size={16} aria-hidden="true" />
              <span>Estimates are for planning only; installation conditions can affect final quantities.</span>
            </div>
          </div>

          <div className="calculator-page-card">
            <form onSubmit={handleCalculate} noValidate>
              <div className="calculator-page-card__header">
                <div>
                  <p className="eyebrow">Room measurements</p>
                  <h2>Calculate your carpet area</h2>
                </div>
                <button className="calculator-page-reset" type="button" onClick={handleReset}>
                  <RotateCcw size={14} /> Reset
                </button>
              </div>

              <div className="calculator-page-units">
                <label htmlFor="calculator-page-unit">Measurements in</label>
                <select
                  id="calculator-page-unit"
                  value={unit}
                  onChange={(event) =>
                    handleUnitChange(event.currentTarget.value === 'm' ? 'm' : 'ft')
                  }
                >
                  <option value="ft">Feet</option>
                  <option value="m">Metres</option>
                </select>
              </div>

              <div className="calculator-page-fields">
                <label htmlFor="calculator-page-length">
                  Room length <span>({unit === 'ft' ? 'ft' : 'm'})</span>
                  <input
                    id="calculator-page-length"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={length}
                    onChange={(event) => {
                      setLength(event.currentTarget.value);
                      setCalculation(null);
                      setCalculationError('');
                    }}
                    aria-invalid={hasAttemptedCalculation && Boolean(lengthError)}
                    aria-describedby={
                      hasAttemptedCalculation && lengthError
                        ? 'calculator-page-length-error'
                        : undefined
                    }
                    placeholder="e.g. 12"
                  />
                  {hasAttemptedCalculation && lengthError && (
                    <small className="calculator-page-field-error" id="calculator-page-length-error">
                      {lengthError}
                    </small>
                  )}
                </label>

                <label htmlFor="calculator-page-width">
                  Room width <span>({unit === 'ft' ? 'ft' : 'm'})</span>
                  <input
                    id="calculator-page-width"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={width}
                    onChange={(event) => {
                      setWidth(event.currentTarget.value);
                      setCalculation(null);
                      setCalculationError('');
                    }}
                    aria-invalid={hasAttemptedCalculation && Boolean(widthError)}
                    aria-describedby={
                      hasAttemptedCalculation && widthError
                        ? 'calculator-page-width-error'
                        : undefined
                    }
                    placeholder="e.g. 14"
                  />
                  {hasAttemptedCalculation && widthError && (
                    <small className="calculator-page-field-error" id="calculator-page-width-error">
                      {widthError}
                    </small>
                  )}
                </label>
              </div>

              <div className="calculator-page-options">
                <label htmlFor="calculator-page-wastage">Wastage allowance</label>
                <select
                  id="calculator-page-wastage"
                  value={wastage}
                  onChange={(event) => {
                    setWastage(Number(event.currentTarget.value));
                    setCalculation(null);
                  }}
                >
                  {[0, 5, 10, 15, 20].map((percentage) => (
                    <option value={percentage} key={percentage}>
                      {percentage}% {percentage === 10 ? '(recommended)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="calculator-page-product">
                <label htmlFor="calculator-page-carpet">Choose a carpet for pricing</label>
                <select
                  id="calculator-page-carpet"
                  value={selectedCarpetId}
                  onChange={(event) => setSelectedCarpetId(event.currentTarget.value)}
                >
                  {carpetCatalog.map((carpet) => (
                    <option key={carpet.id} value={carpet.id}>
                      {carpet.name}
                    </option>
                  ))}
                </select>

                {selectedCarpet && (
                  <div className="calculator-page-product__selected">
                    <img src={selectedCarpet.images[0]} alt="" loading="lazy" decoding="async" />
                    <div>
                      <strong>{selectedCarpet.name}</strong>
                      <span>{selectedCarpet.spaceCategories[0]}</span>
                      <span>
                        {selectedCarpet.priceRange
                          ? `${selectedCarpet.priceRange} (indicative)`
                          : 'Price on request'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {calculationError && (
                <p className="calculator-page-error" role="alert">
                  {calculationError}
                </p>
              )}

              <div className="calculator-page-actions">
                <button className="button button--dark" type="submit">
                  Calculate Area <ArrowRight size={15} />
                </button>
                <Link to="/collections" className="button calculator-page-explore">
                  Explore Collections
                </Link>
              </div>
            </form>

            <aside className="calculator-page-results" aria-live="polite">
              <p className="eyebrow">Your estimate</p>
              <h2>Area &amp; material summary</h2>
              {calculation ? (
                <>
                  <div className="calculator-page-results__row">
                    <span>Room area</span>
                    <strong>
                      {formatArea(calculation.roomSqFt)} sq ft
                      <small>{formatArea(calculation.roomSqM)} sq m</small>
                    </strong>
                  </div>
                  <div className="calculator-page-results__row">
                    <span>Recommended carpet area · {wastage}% allowance</span>
                    <strong>
                      {formatArea(calculation.recommendedSqFt)} sq ft
                      <small>{formatArea(calculation.recommendedSqM)} sq m</small>
                    </strong>
                  </div>
                  <div className="calculator-page-results__price">
                    <span>Indicative carpet cost</span>
                    {selectedCarpet && priceBounds && canShowEstimatedPrice ? (
                      <>
                        <strong>
                          {formatCurrency(estimatedPriceMin)}
                          {priceBounds.max !== priceBounds.min &&
                            ` – ${formatCurrency(estimatedPriceMax)}`}
                        </strong>
                        <small>
                          Based on {selectedCarpet.priceRange} for {formatArea(calculation.recommendedSqFt)} sq ft.
                          Final quote depends on selected design and site conditions.
                        </small>
                      </>
                    ) : selectedCarpet && priceBounds ? (
                      <strong>Unable to estimate this amount</strong>
                    ) : (
                      <strong>Price on request</strong>
                    )}
                  </div>
                </>
              ) : (
                <p className="calculator-page-results__empty">
                  Enter your room dimensions and select Calculate Area to see the estimate.
                </p>
              )}
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
