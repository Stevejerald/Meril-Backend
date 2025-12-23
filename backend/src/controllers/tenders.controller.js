const db = require('../config/db');

/**
 * GET /api/tenders
 * Query Params:
 * page, limit, search, department, state, sort, archived,
 * referenceNumber, city, departmentName, tenderStatus, tenderId,
 * quantityOperator, quantityValue, valueOperator, valueFrom, valueTo, valueUnit
 */
const getTenders = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = '',
      department = '',
      sort = 'desc',
      archived = 'false',
      referenceNumber = '',
      city = '',
      departmentName = '',
      tenderStatus = '',
      tenderId = '',
      quantityOperator = '>=',
      quantityValue = '',
      valueOperator = '=',
      valueFrom = '',
      valueTo = '',
      valueUnit = 'Lakh'
    } = req.query;

    const offset = (page - 1) * limit;

    let where = `WHERE 1=1`;
    const params = [];

    // Basic search (title and bid number)
    if (search) {
      where += ` AND (items LIKE ? OR bid_number LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    // Reference number (bid number)
    if (referenceNumber) {
      where += ` AND bid_number LIKE ?`;
      params.push(`%${referenceNumber}%`);
    }

    // Department name
    if (departmentName) {
      where += ` AND department LIKE ?`;
      params.push(`%${departmentName}%`);
    }

    // City/location (assuming there's a location column, otherwise use department)
    if (city) {
      where += ` AND (department LIKE ? OR items LIKE ?)`;
      params.push(`%${city}%`, `%${city}%`);
    }

    // Tender ID
    if (tenderId) {
      where += ` AND bid_number LIKE ?`;
      params.push(`%${tenderId}%`);
    }

    // Quantity filtering
    if (quantityValue) {
      const qty = parseFloat(quantityValue);
      if (!isNaN(qty)) {
        if (quantityOperator === '>=') {
          where += ` AND quantity >= ?`;
        } else if (quantityOperator === '<=') {
          where += ` AND quantity <= ?`;
        } else if (quantityOperator === '=') {
          where += ` AND quantity = ?`;
        }
        params.push(qty);
      }
    }

    // Value filtering
    if (valueFrom) {
      const multiplier = valueUnit === 'Lakh' ? 1 : 100;
      const fromVal = parseFloat(valueFrom) * multiplier;
      
      if (!isNaN(fromVal)) {
        if (valueOperator === '=') {
          where += ` AND match_relevency = ?`;
          params.push(fromVal);
        } else if (valueOperator === '>=') {
          where += ` AND match_relevency >= ?`;
          params.push(fromVal);
        } else if (valueOperator === '<=') {
          where += ` AND match_relevency <= ?`;
          params.push(fromVal);
        }

        // Handle range (from-to)
        if (valueTo && valueOperator === '=') {
          const toVal = parseFloat(valueTo) * multiplier;
          if (!isNaN(toVal)) {
            where += ` AND match_relevency <= ?`;
            params.push(toVal);
          }
        }
      }
    }

    // Department (legacy parameter)
    if (department) {
      where += ` AND department LIKE ?`;
      params.push(`%${department}%`);
    }

    // Archived/active tenders
    if (archived === 'true') {
      where += ` AND end_date < CURDATE()`;
    } else {
      where += ` AND end_date >= CURDATE()`;
    }

    // Add main_relevency_score filter
    where += ` AND main_relevency_score > 0.65`;

    // Order by main_relevency_score DESC
    const order = 'DESC';

    const dataQuery = `
      SELECT
        bid_number AS T_ID,
        items AS title,
        department,
        start_date,
        end_date,
        quantity AS qty,
        is_interested AS interested,
        match_relevency AS value,
        detail_url
      FROM gem_tenders
      ${where}
      ORDER BY main_relevency_score ${order}
      LIMIT ? OFFSET ?
    `;

    const countQuery = `
      SELECT COUNT(*) as total
      FROM gem_tenders
      ${where}
    `;

    const [rows] = await db.query(dataQuery, [...params, +limit, +offset]);
    const [[count]] = await db.query(countQuery, params);

    res.json({
      page: +page,
      limit: +limit,
      total: count.total,
      totalPages: Math.ceil(count.total / limit),
      data: rows.map(r => ({
        ...r,
        interested: !!r.interested
      }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch tenders' });
  }
};

/**
 * PATCH /api/tenders/:bidNumber/interest
 */
const toggleInterested = async (req, res) => {
  const { bidNumber } = req.params;

  try {
    await db.query(
      `UPDATE gem_tenders
       SET is_interested = IF(is_interested = 1, 0, 1)
       WHERE bid_number = ?`,
      [bidNumber]
    );

    res.json({ message: 'Interest updated' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update interest' });
  }
};

module.exports = {
  getTenders,
  toggleInterested
};
