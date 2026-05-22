const express = require('express');
const router = express.Router();
const multer = require('multer');
const csv = require('csv-parser');
const { Readable } = require('stream');
const Contact = require('../models/Contact');
const { protect } = require('../middleware/auth');
const XLSX = require('xlsx');

// Multer configuration for memory storage (no temp files on disk)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// @route   GET /api/contacts
// @desc    Get all user contacts with sorting and filtering
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { sortBy, tag, company, favoritesOnly } = req.query;
    
    // Build query filter
    const filter = { userId: req.user._id };
    
    if (favoritesOnly === 'true') {
      filter.favorite = true;
    }
    
    if (tag) {
      // Matches tags case-insensitively
      filter.tags = { $in: [new RegExp(`^${tag}$`, 'i')] };
    }
    
    if (company) {
      filter.company = new RegExp(company, 'i');
    }

    // Build sorting parameters
    let sortOptions = {};
    if (sortBy === 'alphabetical') {
      sortOptions = { name: 1 };
    } else if (sortBy === 'recent') {
      sortOptions = { createdAt: -1 };
    } else if (sortBy === 'favorite') {
      sortOptions = { favorite: -1, name: 1 }; // Favorites first, then alphabetical
    } else {
      sortOptions = { name: 1 }; // Default alphabetical
    }

    const contacts = await Contact.find(filter).sort(sortOptions);
    return res.json(contacts);
  } catch (error) {
    console.error('Error fetching contacts:', error);
    return res.status(500).json({ message: 'Server error fetching contacts' });
  }
});

// @route   GET /api/contacts/search
// @desc    Search contacts by Name, Phone, Email, or Company (case-insensitive, partial matching)
// @access  Private
router.get('/search', protect, async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      // If query is empty, return all contacts
      const contacts = await Contact.find({ userId: req.user._id }).sort({ name: 1 });
      return res.json(contacts);
    }

    const regex = new RegExp(q.trim(), 'i');
    
    // Search within user's contacts
    const contacts = await Contact.find({
      userId: req.user._id,
      $or: [
        { name: regex },
        { phone: regex },
        { email: regex },
        { company: regex },
        { tags: { $in: [regex] } }
      ]
    }).sort({ name: 1 });

    return res.json(contacts);
  } catch (error) {
    console.error('Search error:', error);
    return res.status(500).json({ message: 'Server error searching contacts' });
  }
});

// @route   POST /api/contacts
// @desc    Add contact
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { name, phone, email, company, address, tags, favorite } = req.body;

    // Validation
    if (!name) {
      return res.status(400).json({ message: 'Name is required' });
    }
    if (!phone) {
      return res.status(400).json({ message: 'Phone number is required' });
    }

    // Phone length validation (7 to 20 characters)
    const cleanedPhone = phone.trim();
    if (cleanedPhone.length < 7 || cleanedPhone.length > 20) {
      return res.status(400).json({ message: 'Phone number length must be between 7 and 20 characters' });
    }

    // Email validation if provided
    if (email) {
      const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'Invalid email address format' });
      }
    }

    // Unique phone number per user validation
    const duplicate = await Contact.findOne({ userId: req.user._id, phone: cleanedPhone });
    if (duplicate) {
      return res.status(400).json({ message: `A contact with phone number '${phone}' already exists` });
    }

    // Parse tags if it comes as a comma-separated string or array
    let processedTags = [];
    if (Array.isArray(tags)) {
      processedTags = tags.map(t => t.trim()).filter(Boolean);
    } else if (typeof tags === 'string') {
      processedTags = tags.split(',').map(t => t.trim()).filter(Boolean);
    }

    const contact = new Contact({
      userId: req.user._id,
      name: name.trim(),
      phone: cleanedPhone,
      email: email ? email.trim() : '',
      company: company ? company.trim() : '',
      address: address ? address.trim() : '',
      tags: processedTags,
      favorite: !!favorite
    });

    const savedContact = await contact.save();
    return res.status(201).json(savedContact);
  } catch (error) {
    console.error('Error creating contact:', error);
    return res.status(500).json({ message: 'Server error creating contact' });
  }
});

// @route   GET /api/contacts/export
// @desc    Export all user contacts to CSV or Excel
// @access  Private
router.get('/export', protect, async (req, res) => {
  try {
    const { format } = req.query; // 'csv' or 'xlsx'
    const contacts = await Contact.find({ userId: req.user._id }).sort({ name: 1 });

    if (format === 'xlsx') {
      const exportData = contacts.map(c => ({
        Name: c.name,
        Phone: c.phone,
        Email: c.email || '',
        Company: c.company || '',
        Address: c.address || '',
        Tags: c.tags.join(';'),
        Favorite: c.favorite ? 'true' : 'false'
      }));

      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Contacts');
      const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="phonebook_contacts.xlsx"');
      return res.send(buffer);
    } else {
      // Default: CSV format
      let csvContent = 'Name,Phone,Email,Company,Address,Tags,Favorite\n';
      contacts.forEach(contact => {
        const name = `"${(contact.name || '').replace(/"/g, '""')}"`;
        const phone = `"${(contact.phone || '').replace(/"/g, '""')}"`;
        const email = `"${(contact.email || '').replace(/"/g, '""')}"`;
        const company = `"${(contact.company || '').replace(/"/g, '""')}"`;
        const address = `"${(contact.address || '').replace(/"/g, '""')}"`;
        const tags = `"${(contact.tags || []).join(';').replace(/"/g, '""')}"`;
        const favorite = contact.favorite ? 'true' : 'false';
        csvContent += `${name},${phone},${email},${company},${address},${tags},${favorite}\n`;
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="phonebook_contacts.csv"');
      return res.status(200).send(csvContent);
    }
  } catch (error) {
    console.error('Export error:', error);
    return res.status(500).json({ message: 'Server error exporting contacts' });
  }
});

// @route   POST /api/contacts/import
// @desc    Import contacts from CSV or Excel file
// @access  Private
router.post('/import', protect, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a CSV or Excel file' });
    }

    const fileExtension = req.file.originalname.split('.').pop().toLowerCase();
    let results = [];

    if (fileExtension === 'csv') {
      // Parse CSV buffer
      const bufferStream = Readable.from(req.file.buffer.toString());
      await new Promise((resolve, reject) => {
        bufferStream.pipe(csv())
          .on('data', (data) => results.push(data))
          .on('end', resolve)
          .on('error', reject);
      });
    } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      // Parse Excel buffer
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      results = XLSX.utils.sheet_to_json(worksheet);
    } else {
      return res.status(400).json({ message: 'Unsupported file format. Please upload a .csv, .xlsx, or .xls file.' });
    }

    let successCount = 0;
    let duplicateCount = 0;
    let errorCount = 0;
    const errors = [];

    for (let i = 0; i < results.length; i++) {
      const row = results[i];
      // Map possible headers case-insensitively and support common variations
      const nameKey = Object.keys(row).find(k => k.toLowerCase() === 'name');
      const phoneKey = Object.keys(row).find(k => k.toLowerCase() === 'phone');
      const emailKey = Object.keys(row).find(k => k.toLowerCase() === 'email');
      const companyKey = Object.keys(row).find(k => k.toLowerCase() === 'company');
      const addressKey = Object.keys(row).find(k => k.toLowerCase() === 'address');
      const tagsKey = Object.keys(row).find(k => k.toLowerCase() === 'tags');
      const favKey = Object.keys(row).find(k => k.toLowerCase() === 'favorite');

      const name = nameKey ? String(row[nameKey]) : '';
      const phone = phoneKey ? String(row[phoneKey]) : '';
      const email = emailKey ? String(row[emailKey]) : '';
      const company = companyKey ? String(row[companyKey]) : '';
      const address = addressKey ? String(row[addressKey]) : '';
      const tagsStr = tagsKey ? String(row[tagsKey]) : '';
      const favStr = favKey ? String(row[favKey]) : '';

      if (!name.trim()) {
        errorCount++;
        errors.push(`Row ${i + 2}: Name is required`);
        continue;
      }
      if (!phone.trim()) {
        errorCount++;
        errors.push(`Row ${i + 2}: Phone number is required`);
        continue;
      }

      const cleanedPhone = phone.trim();
      if (cleanedPhone.length < 7 || cleanedPhone.length > 20) {
        errorCount++;
        errors.push(`Row ${i + 2}: Phone must be between 7 and 20 characters`);
        continue;
      }

      // Check unique phone number for this user
      const exists = await Contact.findOne({ userId: req.user._id, phone: cleanedPhone });
      if (exists) {
        duplicateCount++;
        errors.push(`Row ${i + 2}: Contact with phone ${cleanedPhone} already exists`);
        continue;
      }

      // Format tags
      let parsedTags = [];
      if (tagsStr) {
        parsedTags = tagsStr.split(/[;,]/).map(t => t.trim()).filter(Boolean);
      }

      const favorite = favStr.trim().toLowerCase() === 'true';

      const newContact = new Contact({
        userId: req.user._id,
        name: name.trim(),
        phone: cleanedPhone,
        email: email ? email.trim() : '',
        company: company ? company.trim() : '',
        address: address ? address.trim() : '',
        tags: parsedTags,
        favorite
      });

      await newContact.save();
      successCount++;
    }

    return res.json({
      message: `Import complete. Imported: ${successCount}, Duplicates skipped: ${duplicateCount}, Errors: ${errorCount}`,
      successCount,
      duplicateCount,
      errorCount,
      errors
    });

  } catch (error) {
    console.error('Import error:', error);
    return res.status(500).json({ message: 'Server error importing contacts' });
  }
});

// @route   GET /api/contacts/:id
// @desc    Get contact details by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const contact = await Contact.findOne({ _id: req.params.id, userId: req.user._id });
    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }
    return res.json(contact);
  } catch (error) {
    console.error('Error fetching contact:', error);
    return res.status(500).json({ message: 'Server error fetching contact details' });
  }
});

// @route   PUT /api/contacts/:id
// @desc    Update contact
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const { name, phone, email, company, address, tags, favorite } = req.body;
    const contactId = req.params.id;

    // Check if contact exists and belongs to user
    let contact = await Contact.findOne({ _id: contactId, userId: req.user._id });
    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    // If updating phone, check for duplicates and length
    if (phone) {
      const cleanedPhone = phone.trim();
      if (cleanedPhone.length < 7 || cleanedPhone.length > 20) {
        return res.status(400).json({ message: 'Phone number length must be between 7 and 20 characters' });
      }

      if (cleanedPhone !== contact.phone) {
        const duplicate = await Contact.findOne({ userId: req.user._id, phone: cleanedPhone });
        if (duplicate) {
          return res.status(400).json({ message: `A contact with phone number '${phone}' already exists` });
        }
        contact.phone = cleanedPhone;
      }
    }

    if (email) {
      const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'Invalid email address format' });
      }
      contact.email = email.trim();
    } else if (email === '') {
      contact.email = '';
    }

    if (name) contact.name = name.trim();
    if (company !== undefined) contact.company = company.trim();
    if (address !== undefined) contact.address = address.trim();
    
    if (tags !== undefined) {
      if (Array.isArray(tags)) {
        contact.tags = tags.map(t => t.trim()).filter(Boolean);
      } else if (typeof tags === 'string') {
        contact.tags = tags.split(',').map(t => t.trim()).filter(Boolean);
      }
    }

    if (favorite !== undefined) {
      contact.favorite = !!favorite;
    }

    const updatedContact = await contact.save();
    return res.json(updatedContact);
  } catch (error) {
    console.error('Error updating contact:', error);
    return res.status(500).json({ message: 'Server error updating contact' });
  }
});

// @route   DELETE /api/contacts/:id
// @desc    Delete contact
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const contact = await Contact.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }
    return res.json({ message: 'Contact removed successfully' });
  } catch (error) {
    console.error('Error deleting contact:', error);
    return res.status(500).json({ message: 'Server error deleting contact' });
  }
});

// Export/Import routes moved above to prevent routing collision

module.exports = router;
