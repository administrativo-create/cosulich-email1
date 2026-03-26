const functions  = require('firebase-functions');
const nodemailer = require('nodemailer');
const cors       = require('cors')({ origin: true });

// Lê as credenciais configuradas via Firebase CLI
const EMAIL_USER = functions.config().email.user;
const EMAIL_PASS = functions.config().email.pass.replace(/\s/g, '');
const EMAIL_NAME = functions.config().email.name || 'RH – Fratelli Cosulich';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: EMAIL_USER, pass: EMAIL_PASS }
});

// Rota: verificar se servidor está online
exports.ping = functions.https.onRequest(function(req, res) {
  cors(req, res, function() {
    res.json({ ok: true, user: EMAIL_USER });
  });
});

// Rota: envio de e-mail
exports.sendEmail = functions.https.onRequest(function(req, res) {
  cors(req, res, async function() {
    if (req.method !== 'POST') {
      return res.status(405).json({ ok: false, error: 'Método não permitido.' });
    }

    var to         = req.body.to;
    var subject    = req.body.subject;
    var html       = req.body.html;
    var attachment = req.body.attachment;

    if (!to || !subject || !html) {
      return res.status(400).json({ ok: false, error: 'Campos obrigatórios ausentes.' });
    }

    var mail = {
      from:    '"' + EMAIL_NAME + '" <' + EMAIL_USER + '>',
      to:      to,
      subject: subject,
      html:    html
    };

    if (attachment && attachment.data && attachment.name) {
      var base64 = attachment.data.indexOf(',') > -1
        ? attachment.data.split(',')[1]
        : attachment.data;
      mail.attachments = [{
        filename:    attachment.name,
        content:     base64,
        encoding:    'base64',
        contentType: attachment.type || 'application/octet-stream'
      }];
    }

    try {
      await transporter.sendMail(mail);
      console.log('✅ Enviado → ' + to);
      res.json({ ok: true });
    } catch (err) {
      console.error('❌ Erro → ' + err.message);
      res.status(500).json({ ok: false, error: err.message });
    }
  });
});
