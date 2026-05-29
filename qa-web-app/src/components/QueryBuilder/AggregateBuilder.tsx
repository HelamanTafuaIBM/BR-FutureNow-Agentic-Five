import React, { useState } from "react";
import {
    IAggregateExpression,
    IGroupBy,
    AggregateType,
    DateGrouping,
    IEntityMetadata,
    AttributeType,
    getAggregateTypeDisplayName,
    getDateGroupingDisplayName,
    isNumericAggregate,
    requiresAttribute
} from "../../types";
import { validateAggregateExpression, validateGroupBy } from "../../utils/aggregateValidator";

interface AggregateBuilderProps {
    entityMetadata: IEntityMetadata;
    aggregates: IAggregateExpression[];
    groupBy: IGroupBy[];
    onAggregatesChange: (aggregates: IAggregateExpression[]) => void;
    onGroupByChange: (groupBy: IGroupBy[]) => void;
}

/**
 * Component for building aggregate queries with group-by support.
 */
export const AggregateBuilder: React.FC<AggregateBuilderProps> = ({
    entityMetadata,
    aggregates,
    groupBy,
    onAggregatesChange,
    onGroupByChange
}) => {
    const [showAggregateForm, setShowAggregateForm] = useState(false);
    const [showGroupByForm, setShowGroupByForm] = useState(false);

    const handleAddAggregate = () => {
        setShowAggregateForm(true);
    };

    const handleAddGroupBy = () => {
        setShowGroupByForm(true);
    };

    const handleRemoveAggregate = (index: number) => {
        const updated = [...aggregates];
        updated.splice(index, 1);
        onAggregatesChange(updated);
    };

    const handleRemoveGroupBy = (index: number) => {
        const updated = [...groupBy];
        updated.splice(index, 1);
        onGroupByChange(updated);
    };

    return (
        <div className="aggregate-builder">
            <div className="aggregate-section">
                <div className="section-header">
                    <h3>Aggregate Functions</h3>
                    <button onClick={handleAddAggregate} className="add-button">
                        + Add Aggregate
                    </button>
                </div>

                {aggregates.length === 0 && (
                    <div className="empty-state">
                        No aggregate functions defined. Click "Add Aggregate" to get started.
                    </div>
                )}

                {aggregates.map((aggregate, index) => (
                    <AggregateRow
                        key={index}
                        aggregate={aggregate}
                        entityMetadata={entityMetadata}
                        onRemove={() => handleRemoveAggregate(index)}
                        onChange={(updated) => {
                            const newAggregates = [...aggregates];
                            newAggregates[index] = updated;
                            onAggregatesChange(newAggregates);
                        }}
                    />
                ))}

                {showAggregateForm && (
                    <AggregateForm
                        entityMetadata={entityMetadata}
                        onSave={(aggregate) => {
                            onAggregatesChange([...aggregates, aggregate]);
                            setShowAggregateForm(false);
                        }}
                        onCancel={() => setShowAggregateForm(false)}
                    />
                )}
            </div>

            <div className="groupby-section">
                <div className="section-header">
                    <h3>Group By</h3>
                    <button onClick={handleAddGroupBy} className="add-button">
                        + Add Group By
                    </button>
                </div>

                {groupBy.length === 0 && (
                    <div className="empty-state">
                        No group-by clauses defined. Results will show overall totals.
                    </div>
                )}

                {groupBy.map((group, index) => (
                    <GroupByRow
                        key={index}
                        groupBy={group}
                        entityMetadata={entityMetadata}
                        onRemove={() => handleRemoveGroupBy(index)}
                        onChange={(updated) => {
                            const newGroupBy = [...groupBy];
                            newGroupBy[index] = updated;
                            onGroupByChange(newGroupBy);
                        }}
                    />
                ))}

                {showGroupByForm && (
                    <GroupByForm
                        entityMetadata={entityMetadata}
                        onSave={(group) => {
                            onGroupByChange([...groupBy, group]);
                            setShowGroupByForm(false);
                        }}
                        onCancel={() => setShowGroupByForm(false)}
                    />
                )}
            </div>
        </div>
    );
};

interface AggregateRowProps {
    aggregate: IAggregateExpression;
    entityMetadata: IEntityMetadata;
    onRemove: () => void;
    onChange: (aggregate: IAggregateExpression) => void;
}

const AggregateRow: React.FC<AggregateRowProps> = ({ aggregate, entityMetadata, onRemove }) => {
    const errors = validateAggregateExpression(aggregate, entityMetadata);
    const attributeName = aggregate.attribute
        ? entityMetadata.attributes.find((a) => a.logicalName === aggregate.attribute)?.displayName || aggregate.attribute
        : "All Records";

    return (
        <div className={`aggregate-row ${errors.length > 0 ? "has-errors" : ""}`}>
            <div className="aggregate-info">
                <span className="aggregate-type">{getAggregateTypeDisplayName(aggregate.aggregateType)}</span>
                <span className="aggregate-attribute">({attributeName})</span>
                <span className="aggregate-alias">as {aggregate.alias}</span>
                {aggregate.distinct && <span className="distinct-badge">DISTINCT</span>}
            </div>
            <button onClick={onRemove} className="remove-button" title="Remove aggregate">
                ×
            </button>
            {errors.length > 0 && (
                <div className="error-messages">
                    {errors.map((error, i) => (
                        <div key={i} className="error-message">
                            {error}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

interface GroupByRowProps {
    groupBy: IGroupBy;
    entityMetadata: IEntityMetadata;
    onRemove: () => void;
    onChange: (groupBy: IGroupBy) => void;
}

const GroupByRow: React.FC<GroupByRowProps> = ({ groupBy, entityMetadata, onRemove }) => {
    const errors = validateGroupBy(groupBy, entityMetadata);
    const attributeName =
        entityMetadata.attributes.find((a) => a.logicalName === groupBy.attribute)?.displayName || groupBy.attribute;

    return (
        <div className={`groupby-row ${errors.length > 0 ? "has-errors" : ""}`}>
            <div className="groupby-info">
                <span className="groupby-attribute">{attributeName}</span>
                <span className="groupby-alias">as {groupBy.alias}</span>
                {groupBy.dateGrouping && (
                    <span className="date-grouping-badge">
                        by {getDateGroupingDisplayName(groupBy.dateGrouping)}
                    </span>
                )}
            </div>
            <button onClick={onRemove} className="remove-button" title="Remove group-by">
                ×
            </button>
            {errors.length > 0 && (
                <div className="error-messages">
                    {errors.map((error, i) => (
                        <div key={i} className="error-message">
                            {error}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

interface AggregateFormProps {
    entityMetadata: IEntityMetadata;
    onSave: (aggregate: IAggregateExpression) => void;
    onCancel: () => void;
}

const AggregateForm: React.FC<AggregateFormProps> = ({ entityMetadata, onSave, onCancel }) => {
    const [aggregateType, setAggregateType] = useState<AggregateType>(AggregateType.Count);
    const [attribute, setAttribute] = useState("");
    const [alias, setAlias] = useState("");
    const [distinct, setDistinct] = useState(false);

    const needsAttribute = requiresAttribute(aggregateType);
    const numericOnly = isNumericAggregate(aggregateType);

    const availableAttributes = entityMetadata.attributes.filter((attr) => {
        if (!needsAttribute) return false;
        if (numericOnly) {
            return [
                AttributeType.Integer,
                AttributeType.BigInt,
                AttributeType.Decimal,
                AttributeType.Double,
                AttributeType.Money
            ].includes(attr.attributeType);
        }
        return true;
    });

    const handleSave = () => {
        const aggregate: IAggregateExpression = {
            aggregateType,
            attribute: needsAttribute ? attribute : "",
            alias: alias || `${aggregateType}_${attribute || "all"}`,
            distinct: distinct && aggregateType !== AggregateType.Count,
            entityName: entityMetadata.logicalName
        };

        onSave(aggregate);
    };

    const canSave = !needsAttribute || attribute.length > 0;

    return (
        <div className="aggregate-form">
            <div className="form-group">
                <label>Aggregate Function</label>
                <select value={aggregateType} onChange={(e) => setAggregateType(e.target.value as AggregateType)}>
                    {Object.values(AggregateType).map((type) => (
                        <option key={type} value={type}>
                            {getAggregateTypeDisplayName(type)}
                        </option>
                    ))}
                </select>
            </div>

            {needsAttribute && (
                <div className="form-group">
                    <label>Attribute</label>
                    <select value={attribute} onChange={(e) => setAttribute(e.target.value)}>
                        <option value="">-- Select Attribute --</option>
                        {availableAttributes.map((attr) => (
                            <option key={attr.logicalName} value={attr.logicalName}>
                                {attr.displayName}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            <div className="form-group">
                <label>Alias</label>
                <input
                    type="text"
                    value={alias}
                    onChange={(e) => setAlias(e.target.value)}
                    placeholder={`${aggregateType}_${attribute || "all"}`}
                />
            </div>

            {aggregateType !== AggregateType.Count && (
                <div className="form-group checkbox">
                    <label>
                        <input type="checkbox" checked={distinct} onChange={(e) => setDistinct(e.target.checked)} />
                        Apply DISTINCT
                    </label>
                </div>
            )}

            <div className="form-actions">
                <button onClick={handleSave} disabled={!canSave} className="save-button">
                    Add
                </button>
                <button onClick={onCancel} className="cancel-button">
                    Cancel
                </button>
            </div>
        </div>
    );
};

interface GroupByFormProps {
    entityMetadata: IEntityMetadata;
    onSave: (groupBy: IGroupBy) => void;
    onCancel: () => void;
}

const GroupByForm: React.FC<GroupByFormProps> = ({ entityMetadata, onSave, onCancel }) => {
    const [attribute, setAttribute] = useState("");
    const [alias, setAlias] = useState("");
    const [dateGrouping, setDateGrouping] = useState<DateGrouping | undefined>(undefined);

    const selectedAttribute = entityMetadata.attributes.find((a) => a.logicalName === attribute);
    const isDateAttribute = selectedAttribute?.attributeType === AttributeType.DateTime;

    const handleSave = () => {
        const groupBy: IGroupBy = {
            attribute,
            alias: alias || attribute,
            dateGrouping: isDateAttribute ? dateGrouping : undefined,
            entityName: entityMetadata.logicalName
        };

        onSave(groupBy);
    };

    const canSave = attribute.length > 0;

    return (
        <div className="groupby-form">
            <div className="form-group">
                <label>Attribute</label>
                <select value={attribute} onChange={(e) => setAttribute(e.target.value)}>
                    <option value="">-- Select Attribute --</option>
                    {entityMetadata.attributes.map((attr) => (
                        <option key={attr.logicalName} value={attr.logicalName}>
                            {attr.displayName}
                        </option>
                    ))}
                </select>
            </div>

            <div className="form-group">
                <label>Alias</label>
                <input
                    type="text"
                    value={alias}
                    onChange={(e) => setAlias(e.target.value)}
                    placeholder={attribute}
                />
            </div>

            {isDateAttribute && (
                <div className="form-group">
                    <label>Date Grouping</label>
                    <select
                        value={dateGrouping || ""}
                        onChange={(e) => setDateGrouping(e.target.value ? (e.target.value as DateGrouping) : undefined)}
                    >
                        <option value="">None (Full Date/Time)</option>
                        {Object.values(DateGrouping).map((grouping) => (
                            <option key={grouping} value={grouping}>
                                {getDateGroupingDisplayName(grouping)}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            <div className="form-actions">
                <button onClick={handleSave} disabled={!canSave} className="save-button">
                    Add
                </button>
                <button onClick={onCancel} className="cancel-button">
                    Cancel
                </button>
            </div>
        </div>
    );
};

// Made with Bob