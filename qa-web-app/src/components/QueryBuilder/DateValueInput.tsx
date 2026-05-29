import React from 'react';
import {
  DateOperator,
  DateInputType,
  IDateValue,
  getOperatorMetadata,
  getOperatorInputType
} from '../../types/dateOperators';

interface IDateValueInputProps {
  operator: DateOperator;
  value: IDateValue;
  onChange: (value: IDateValue) => void;
  disabled?: boolean;
}

/**
 * Date Value Input Component
 * Dynamically renders appropriate input controls based on date operator
 */
export const DateValueInput: React.FC<IDateValueInputProps> = ({
  operator,
  value,
  onChange,
  disabled = false
}) => {
  const metadata = getOperatorMetadata(operator);
  const inputType = getOperatorInputType(operator);

  const handleSingleDateChange = (date: string) => {
    onChange({
      ...value,
      operator,
      value: date
    });
  };

  const handleNumberChange = (num: number) => {
    onChange({
      ...value,
      operator,
      value: num
    });
  };

  const handleDateRangeChange = (field: 'startDate' | 'endDate', date: string) => {
    onChange({
      ...value,
      operator,
      [field]: date
    });
  };

  const handleFiscalYearChange = (year: number) => {
    onChange({
      ...value,
      operator,
      fiscalYear: year
    });
  };

  const handleFiscalPeriodChange = (period: number) => {
    onChange({
      ...value,
      operator,
      fiscalPeriod: period
    });
  };

  // Format date for input (YYYY-MM-DD)
  const formatDateForInput = (dateStr?: string): string => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toISOString().split('T')[0];
    } catch {
      return '';
    }
  };

  // Get current year for fiscal year selector
  const currentYear = new Date().getFullYear();
  const fiscalYearOptions = Array.from({ length: 20 }, (_, i) => currentYear - 10 + i);

  // Render based on input type
  switch (inputType) {
    case DateInputType.None:
      return (
        <div className="date-value-input no-input">
          <span className="no-input-message">
            No additional input required
          </span>
          <style>{`
            .date-value-input.no-input {
              padding: 8px 12px;
              background: #f0f0f0;
              border: 1px dashed #ccc;
              border-radius: 4px;
              text-align: center;
            }

            .no-input-message {
              color: #666;
              font-style: italic;
              font-size: 13px;
            }
          `}</style>
        </div>
      );

    case DateInputType.SingleDate:
      return (
        <div className="date-value-input single-date">
          <label className="input-label">
            Select Date:
          </label>
          <input
            type="date"
            value={formatDateForInput(value.value as string)}
            onChange={(e) => handleSingleDateChange(e.target.value)}
            disabled={disabled}
            className="date-input"
            required
          />
          <style>{`
            .date-value-input.single-date {
              display: flex;
              flex-direction: column;
              gap: 6px;
            }

            .input-label {
              font-weight: 600;
              font-size: 13px;
              color: #333;
            }

            .date-input {
              padding: 8px 12px;
              border: 1px solid #ccc;
              border-radius: 4px;
              font-size: 14px;
              font-family: inherit;
            }

            .date-input:focus {
              outline: none;
              border-color: #0078d4;
              box-shadow: 0 0 0 2px rgba(0, 120, 212, 0.1);
            }

            .date-input:disabled {
              background: #f5f5f5;
              cursor: not-allowed;
            }
          `}</style>
        </div>
      );

    case DateInputType.DateRange:
      return (
        <div className="date-value-input date-range">
          <div className="date-range-field">
            <label className="input-label">
              Start Date:
            </label>
            <input
              type="date"
              value={formatDateForInput(value.startDate)}
              onChange={(e) => handleDateRangeChange('startDate', e.target.value)}
              disabled={disabled}
              className="date-input"
              required
            />
          </div>
          <div className="date-range-separator">to</div>
          <div className="date-range-field">
            <label className="input-label">
              End Date:
            </label>
            <input
              type="date"
              value={formatDateForInput(value.endDate)}
              onChange={(e) => handleDateRangeChange('endDate', e.target.value)}
              disabled={disabled}
              className="date-input"
              required
            />
          </div>
          <style>{`
            .date-value-input.date-range {
              display: flex;
              flex-direction: column;
              gap: 12px;
            }

            .date-range-field {
              display: flex;
              flex-direction: column;
              gap: 6px;
            }

            .date-range-separator {
              text-align: center;
              color: #666;
              font-weight: 600;
              font-size: 13px;
              padding: 4px 0;
            }
          `}</style>
        </div>
      );

    case DateInputType.Number:
      const numValue = typeof value.value === 'number' ? value.value : 1;
      return (
        <div className="date-value-input number-input">
          <label className="input-label">
            Enter Value:
          </label>
          <div className="number-input-wrapper">
            <input
              type="number"
              value={numValue}
              onChange={(e) => handleNumberChange(parseInt(e.target.value, 10))}
              disabled={disabled}
              className="number-field"
              min={metadata.minValue || 1}
              max={metadata.maxValue}
              required
            />
            <span className="number-unit">
              {operator.includes('hour') ? 'hours' :
               operator.includes('day') ? 'days' :
               operator.includes('week') ? 'weeks' :
               operator.includes('month') ? 'months' :
               operator.includes('year') ? 'years' : ''}
            </span>
          </div>
          {metadata.minValue !== undefined && metadata.maxValue !== undefined && (
            <span className="input-hint">
              Range: {metadata.minValue} - {metadata.maxValue}
            </span>
          )}
          <style>{`
            .date-value-input.number-input {
              display: flex;
              flex-direction: column;
              gap: 6px;
            }

            .number-input-wrapper {
              display: flex;
              align-items: center;
              gap: 8px;
            }

            .number-field {
              flex: 1;
              padding: 8px 12px;
              border: 1px solid #ccc;
              border-radius: 4px;
              font-size: 14px;
              font-family: inherit;
            }

            .number-field:focus {
              outline: none;
              border-color: #0078d4;
              box-shadow: 0 0 0 2px rgba(0, 120, 212, 0.1);
            }

            .number-field:disabled {
              background: #f5f5f5;
              cursor: not-allowed;
            }

            .number-unit {
              color: #666;
              font-size: 13px;
              font-weight: 600;
            }

            .input-hint {
              font-size: 12px;
              color: #666;
              font-style: italic;
            }
          `}</style>
        </div>
      );

    case DateInputType.FiscalYear:
      return (
        <div className="date-value-input fiscal-year">
          <label className="input-label">
            Select Fiscal Year:
          </label>
          <select
            value={value.fiscalYear || currentYear}
            onChange={(e) => handleFiscalYearChange(parseInt(e.target.value, 10))}
            disabled={disabled}
            className="fiscal-select"
            required
          >
            {fiscalYearOptions.map(year => (
              <option key={year} value={year}>
                FY {year}
              </option>
            ))}
          </select>
          <style>{`
            .date-value-input.fiscal-year {
              display: flex;
              flex-direction: column;
              gap: 6px;
            }

            .fiscal-select {
              padding: 8px 12px;
              border: 1px solid #ccc;
              border-radius: 4px;
              font-size: 14px;
              font-family: inherit;
              background: white;
              cursor: pointer;
            }

            .fiscal-select:focus {
              outline: none;
              border-color: #0078d4;
              box-shadow: 0 0 0 2px rgba(0, 120, 212, 0.1);
            }

            .fiscal-select:disabled {
              background: #f5f5f5;
              cursor: not-allowed;
            }
          `}</style>
        </div>
      );

    case DateInputType.FiscalPeriod:
      return (
        <div className="date-value-input fiscal-period">
          <label className="input-label">
            Select Fiscal Period:
          </label>
          <div className="fiscal-period-inputs">
            <select
              value={value.fiscalYear || currentYear}
              onChange={(e) => handleFiscalYearChange(parseInt(e.target.value, 10))}
              disabled={disabled}
              className="fiscal-select year-select"
              required
            >
              {fiscalYearOptions.map(year => (
                <option key={year} value={year}>
                  FY {year}
                </option>
              ))}
            </select>
            <select
              value={value.fiscalPeriod || 1}
              onChange={(e) => handleFiscalPeriodChange(parseInt(e.target.value, 10))}
              disabled={disabled}
              className="fiscal-select period-select"
              required
            >
              <option value={1}>Q1 (Period 1)</option>
              <option value={2}>Q2 (Period 2)</option>
              <option value={3}>Q3 (Period 3)</option>
              <option value={4}>Q4 (Period 4)</option>
            </select>
          </div>
          <span className="input-hint">
            Select fiscal year and period (quarter)
          </span>
          <style>{`
            .date-value-input.fiscal-period {
              display: flex;
              flex-direction: column;
              gap: 6px;
            }

            .fiscal-period-inputs {
              display: flex;
              gap: 8px;
            }

            .year-select {
              flex: 1;
            }

            .period-select {
              flex: 1.5;
            }
          `}</style>
        </div>
      );

    default:
      return (
        <div className="date-value-input error">
          <span className="error-message">
            Unsupported input type: {inputType}
          </span>
          <style>{`
            .date-value-input.error {
              padding: 8px 12px;
              background: #fff4f4;
              border: 1px solid #d13438;
              border-radius: 4px;
            }

            .error-message {
              color: #d13438;
              font-size: 13px;
            }
          `}</style>
        </div>
      );
  }
};

export default DateValueInput;

// Made with Bob
