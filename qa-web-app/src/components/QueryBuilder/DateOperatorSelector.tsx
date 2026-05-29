import React, { useState, useMemo } from 'react';
import {
  DateOperator,
  DateOperatorCategory,
  IDateOperatorMetadata,
  DATE_OPERATOR_METADATA,
  getOperatorsByCategory
} from '../../types/dateOperators';

interface IDateOperatorSelectorProps {
  value: DateOperator;
  onChange: (operator: DateOperator) => void;
  disabled?: boolean;
}

/**
 * Date Operator Selector Component
 * Provides categorized selection of date operators with search and tooltips
 */
export const DateOperatorSelector: React.FC<IDateOperatorSelectorProps> = ({
  value,
  onChange,
  disabled = false
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<DateOperatorCategory>>(
    new Set([DateOperatorCategory.Absolute, DateOperatorCategory.Period])
  );

  // Filter operators based on search term
  const filteredOperators = useMemo(() => {
    if (!searchTerm) {
      return DATE_OPERATOR_METADATA;
    }

    const term = searchTerm.toLowerCase();
    const filtered: Partial<Record<DateOperator, IDateOperatorMetadata>> = {};

    Object.entries(DATE_OPERATOR_METADATA).forEach(([key, meta]) => {
      if (
        meta.displayName.toLowerCase().includes(term) ||
        meta.description.toLowerCase().includes(term) ||
        meta.example.toLowerCase().includes(term)
      ) {
        filtered[key as DateOperator] = meta;
      }
    });

    return filtered;
  }, [searchTerm]);

  // Group operators by category
  const operatorsByCategory = useMemo(() => {
    const grouped: Partial<Record<DateOperatorCategory, IDateOperatorMetadata[]>> = {};

    Object.values(filteredOperators).forEach(meta => {
      if (!grouped[meta.category]) {
        grouped[meta.category] = [];
      }
      grouped[meta.category]!.push(meta);
    });

    return grouped;
  }, [filteredOperators]);

  const toggleCategory = (category: DateOperatorCategory) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(category)) {
      newExpanded.delete(category);
    } else {
      newExpanded.add(category);
    }
    setExpandedCategories(newExpanded);
  };

  const handleOperatorSelect = (operator: DateOperator) => {
    onChange(operator);
  };

  const getCategoryDisplayName = (category: DateOperatorCategory): string => {
    const names: Record<DateOperatorCategory, string> = {
      [DateOperatorCategory.Absolute]: 'Absolute Dates',
      [DateOperatorCategory.Relative]: 'Relative Dates',
      [DateOperatorCategory.Period]: 'Time Periods',
      [DateOperatorCategory.Fiscal]: 'Fiscal Calendar',
      [DateOperatorCategory.Advanced]: 'Advanced'
    };
    return names[category];
  };

  const getCategoryIcon = (category: DateOperatorCategory): string => {
    const icons: Record<DateOperatorCategory, string> = {
      [DateOperatorCategory.Absolute]: '📅',
      [DateOperatorCategory.Relative]: '⏱️',
      [DateOperatorCategory.Period]: '📆',
      [DateOperatorCategory.Fiscal]: '💼',
      [DateOperatorCategory.Advanced]: '⚙️'
    };
    return icons[category];
  };

  const selectedMetadata = DATE_OPERATOR_METADATA[value];

  return (
    <div className="date-operator-selector">
      {/* Current Selection Display */}
      <div className="current-selection">
        <label className="selection-label">Date Operator:</label>
        <div className="selected-operator" title={selectedMetadata.description}>
          <span className="operator-icon">
            {getCategoryIcon(selectedMetadata.category)}
          </span>
          <span className="operator-name">{selectedMetadata.displayName}</span>
          <span className="operator-example">({selectedMetadata.example})</span>
        </div>
      </div>

      {/* Dropdown/Selector */}
      <div className="operator-dropdown">
        {/* Search Box */}
        <div className="search-box">
          <input
            type="text"
            placeholder="Search operators..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            disabled={disabled}
            className="search-input"
          />
          {searchTerm && (
            <button
              className="clear-search"
              onClick={() => setSearchTerm('')}
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        {/* Categorized Operator List */}
        <div className="operator-categories">
          {Object.entries(operatorsByCategory).map(([category, operators]) => {
            const cat = category as DateOperatorCategory;
            const isExpanded = expandedCategories.has(cat);

            return (
              <div key={category} className="operator-category">
                {/* Category Header */}
                <button
                  className={`category-header ${isExpanded ? 'expanded' : 'collapsed'}`}
                  onClick={() => toggleCategory(cat)}
                  disabled={disabled}
                >
                  <span className="category-icon">{getCategoryIcon(cat)}</span>
                  <span className="category-name">{getCategoryDisplayName(cat)}</span>
                  <span className="category-count">({operators?.length || 0})</span>
                  <span className="expand-icon">{isExpanded ? '▼' : '▶'}</span>
                </button>

                {/* Category Operators */}
                {isExpanded && operators && (
                  <div className="category-operators">
                    {operators.map(meta => (
                      <button
                        key={meta.operator}
                        className={`operator-option ${
                          value === meta.operator ? 'selected' : ''
                        }`}
                        onClick={() => handleOperatorSelect(meta.operator)}
                        disabled={disabled}
                        title={`${meta.description}\n\nExample: ${meta.example}`}
                      >
                        <div className="operator-info">
                          <span className="operator-display-name">
                            {meta.displayName}
                          </span>
                          {meta.requiresValue && (
                            <span className="requires-value-badge">
                              {meta.inputType === 'number' ? '#' : '📅'}
                            </span>
                          )}
                        </div>
                        <div className="operator-description">
                          {meta.description}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* No Results Message */}
        {Object.keys(filteredOperators).length === 0 && (
          <div className="no-results">
            <p>No operators found matching "{searchTerm}"</p>
            <button onClick={() => setSearchTerm('')} className="clear-search-btn">
              Clear search
            </button>
          </div>
        )}
      </div>

      {/* Quick Access Buttons for Common Operators */}
      <div className="quick-access">
        <span className="quick-access-label">Quick:</span>
        <button
          className={`quick-btn ${value === DateOperator.Today ? 'active' : ''}`}
          onClick={() => handleOperatorSelect(DateOperator.Today)}
          disabled={disabled}
          title="Today"
        >
          Today
        </button>
        <button
          className={`quick-btn ${value === DateOperator.LastXDays ? 'active' : ''}`}
          onClick={() => handleOperatorSelect(DateOperator.LastXDays)}
          disabled={disabled}
          title="Last X Days"
        >
          Last X Days
        </button>
        <button
          className={`quick-btn ${value === DateOperator.ThisMonth ? 'active' : ''}`}
          onClick={() => handleOperatorSelect(DateOperator.ThisMonth)}
          disabled={disabled}
          title="This Month"
        >
          This Month
        </button>
        <button
          className={`quick-btn ${value === DateOperator.ThisYear ? 'active' : ''}`}
          onClick={() => handleOperatorSelect(DateOperator.ThisYear)}
          disabled={disabled}
          title="This Year"
        >
          This Year
        </button>
        <button
          className={`quick-btn ${value === DateOperator.Between ? 'active' : ''}`}
          onClick={() => handleOperatorSelect(DateOperator.Between)}
          disabled={disabled}
          title="Between"
        >
          Between
        </button>
      </div>

      <style>{`
        .date-operator-selector {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 12px;
          background: #f9f9f9;
          border: 1px solid #ddd;
          border-radius: 4px;
        }

        .current-selection {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .selection-label {
          font-weight: 600;
          color: #333;
        }

        .selected-operator {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: white;
          border: 2px solid #0078d4;
          border-radius: 4px;
          cursor: help;
        }

        .operator-icon {
          font-size: 16px;
        }

        .operator-name {
          font-weight: 600;
          color: #0078d4;
        }

        .operator-example {
          font-size: 12px;
          color: #666;
          font-style: italic;
        }

        .operator-dropdown {
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-height: 400px;
          overflow-y: auto;
          background: white;
          border: 1px solid #ddd;
          border-radius: 4px;
          padding: 8px;
        }

        .search-box {
          position: relative;
          display: flex;
          align-items: center;
        }

        .search-input {
          flex: 1;
          padding: 8px 32px 8px 12px;
          border: 1px solid #ccc;
          border-radius: 4px;
          font-size: 14px;
        }

        .search-input:focus {
          outline: none;
          border-color: #0078d4;
        }

        .clear-search {
          position: absolute;
          right: 8px;
          background: none;
          border: none;
          cursor: pointer;
          color: #666;
          font-size: 16px;
          padding: 4px;
        }

        .clear-search:hover {
          color: #d13438;
        }

        .operator-categories {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .operator-category {
          border: 1px solid #e0e0e0;
          border-radius: 4px;
          overflow: hidden;
        }

        .category-header {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          background: #f5f5f5;
          border: none;
          cursor: pointer;
          font-weight: 600;
          text-align: left;
          transition: background 0.2s;
        }

        .category-header:hover {
          background: #e8e8e8;
        }

        .category-header.expanded {
          background: #e0e0e0;
        }

        .category-icon {
          font-size: 16px;
        }

        .category-name {
          flex: 1;
          color: #333;
        }

        .category-count {
          font-size: 12px;
          color: #666;
          font-weight: normal;
        }

        .expand-icon {
          font-size: 10px;
          color: #666;
        }

        .category-operators {
          display: flex;
          flex-direction: column;
          gap: 2px;
          padding: 4px;
          background: #fafafa;
        }

        .operator-option {
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 4px;
          padding: 8px 12px;
          background: white;
          border: 1px solid #e0e0e0;
          border-radius: 3px;
          cursor: pointer;
          text-align: left;
          transition: all 0.2s;
        }

        .operator-option:hover {
          background: #f0f8ff;
          border-color: #0078d4;
        }

        .operator-option.selected {
          background: #e6f3ff;
          border-color: #0078d4;
          border-width: 2px;
        }

        .operator-info {
          display: flex;
          align-items: center;
          gap: 8px;
          width: 100%;
        }

        .operator-display-name {
          font-weight: 600;
          color: #333;
        }

        .requires-value-badge {
          font-size: 12px;
          padding: 2px 6px;
          background: #fff4e5;
          border: 1px solid #ffa500;
          border-radius: 3px;
        }

        .operator-description {
          font-size: 12px;
          color: #666;
        }

        .no-results {
          padding: 24px;
          text-align: center;
          color: #666;
        }

        .clear-search-btn {
          margin-top: 8px;
          padding: 6px 12px;
          background: #0078d4;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        }

        .clear-search-btn:hover {
          background: #005a9e;
        }

        .quick-access {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px;
          background: white;
          border: 1px solid #ddd;
          border-radius: 4px;
          flex-wrap: wrap;
        }

        .quick-access-label {
          font-weight: 600;
          color: #666;
          font-size: 12px;
        }

        .quick-btn {
          padding: 6px 12px;
          background: white;
          border: 1px solid #ccc;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
          transition: all 0.2s;
        }

        .quick-btn:hover {
          background: #f0f8ff;
          border-color: #0078d4;
        }

        .quick-btn.active {
          background: #0078d4;
          color: white;
          border-color: #0078d4;
        }

        .quick-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default DateOperatorSelector;

// Made with Bob
