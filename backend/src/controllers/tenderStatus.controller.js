const db = require("../config/db");

// Get tender status history
exports.getTenderStatusHistory = async (req, res) => {
  try {
    const { tenderId } = req.params;
    
    // Convert tender ID format: GEM_2025_B_XXXX -> GEM/2025/B/XXXX
    const bidNumber = tenderId.replace(/_/g, "/");

    const [rows] = await db.query(
      `SELECT status, remarks, created_date, updated_date 
       FROM tender_status_history 
       WHERE bid_number = ? 
       ORDER BY created_date DESC`,
      [bidNumber]
    );

    res.json({
      success: true,
      data: rows
    });

  } catch (err) {
    console.error("Error fetching tender status history:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch tender status history"
    });
  }
};

// Update tender status
exports.updateTenderStatus = async (req, res) => {
  try {
    const { tenderId } = req.params;
    const { status, remarks } = req.body;
    
    // Convert tender ID format
    const bidNumber = tenderId.replace(/_/g, "/");

    // Validate status
    const validStatuses = ['proceed', 'win', 'lose', 'on-hold'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Must be one of: proceed, win, lose, on-hold"
      });
    }

    // Insert new status record
    const [result] = await db.query(
      `INSERT INTO tender_status_history 
       (bid_number, status, remarks, created_date, updated_date) 
       VALUES (?, ?, ?, NOW(), NOW())`,
      [bidNumber, status, remarks]
    );

    res.json({
      success: true,
      message: "Tender status updated successfully",
      data: {
        id: result.insertId,
        bid_number: bidNumber,
        status,
        remarks,
        created_date: new Date(),
        updated_date: new Date()
      }
    });

  } catch (err) {
    console.error("Error updating tender status:", err);
    res.status(500).json({
      success: false,
      message: "Failed to update tender status"
    });
  }
};

// Get current tender status
exports.getCurrentTenderStatus = async (req, res) => {
  try {
    const { tenderId } = req.params;
    
    // Convert tender ID format
    const bidNumber = tenderId.replace(/_/g, "/");

    const [rows] = await db.query(
      `SELECT status, remarks, created_date, updated_date 
       FROM tender_status_history 
       WHERE bid_number = ? 
       ORDER BY created_date DESC 
       LIMIT 1`,
      [bidNumber]
    );

    if (rows.length === 0) {
      return res.json({
        success: true,
        data: null
      });
    }

    res.json({
      success: true,
      data: rows[0]
    });

  } catch (err) {
    console.error("Error fetching current tender status:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch current tender status"
    });
  }
};
