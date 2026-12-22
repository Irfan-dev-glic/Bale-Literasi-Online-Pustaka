/**
 * Google Apps Script untuk Lapak Baca — Bale Literasi
 * Pasang pada Google Form (Script Editor terhubung ke Form) atau Google Sheet respons.
 *
 * Langkah konfigurasi Script Properties (Project Settings -> Script Properties):
 * - WEBHOOK_URL    : https://domain-vercel-anda.vercel.app/api/webhook/form
 * - WEBHOOK_SECRET : nilai yang sama persis dengan WEBHOOK_SECRET di Vercel / .env.local
 */

function onFormSubmit(e) {
  var props = PropertiesService.getScriptProperties();
  var webhookUrl = props.getProperty('WEBHOOK_URL');
  var webhookSecret = props.getProperty('WEBHOOK_SECRET');

  if (!webhookUrl || !webhookSecret) {
    Logger.log('ERROR: WEBHOOK_URL atau WEBHOOK_SECRET belum diatur di Script Properties.');
    return;
  }

  var payload = extractPayloadFromEvent_(e);

  var options = {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'x-webhook-secret': webhookSecret,
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  };

  try {
    var response = UrlFetchApp.fetch(webhookUrl, options);
    var code = response.getResponseCode();
    var body = response.getContentText();
    Logger.log('Webhook status: ' + code + ' | body: ' + body);
  } catch (err) {
    Logger.log('Webhook gagal dikirim: ' + err);
  }
}

/**
 * Sesuaikan judul pertanyaan di bawah agar cocok persis dengan pertanyaan Google Form Anda.
 */
function extractPayloadFromEvent_(e) {
  // Jika trigger dipasang di Google Form (disarankan karena punya response.getId() yang unik)
  if (e && e.response) {
    var itemResponses = e.response.getItemResponses();
    var map = {};
    for (var i = 0; i < itemResponses.length; i++) {
      var title = itemResponses[i].getItem().getTitle().trim();
      var answer = itemResponses[i].getResponse();
      map[title] = typeof answer === 'string' ? answer.trim() : String(answer || '');
    }

    return {
      response_id: 'gform-' + e.response.getId(),
      kode_pengajuan: map['Kode Pengajuan'] || '',
      nama_peminjam: map['Nama Lengkap'] || '',
      no_hp: map['Nomor HP'] || '',
      alamat: map['Alamat Rumah/Kos'] || '',
      book_title: map['Judul Buku'] || '',
      tanggal_rencana_kembali: normalizeDateStr_(map['Tanggal Rencana Kembali'] || ''),
      submitted_at: e.response.getTimestamp().toISOString(),
    };
  }

  // Fallback jika trigger dipasang di Google Sheet (namedValues)
  if (e && e.namedValues) {
    var nv = e.namedValues;
    var rowNum = e.range ? e.range.getRow() : Date.now();
    var ts = nv['Timestamp'] && nv['Timestamp'][0] ? nv['Timestamp'][0] : String(Date.now());
    return {
      response_id: 'gsheet-' + rowNum + '-' + Utilities.base64EncodeWebSafe(ts).slice(0, 12),
      kode_pengajuan: firstVal_(nv['Kode Pengajuan']),
      nama_peminjam: firstVal_(nv['Nama Lengkap']),
      no_hp: firstVal_(nv['Nomor HP']),
      alamat: firstVal_(nv['Alamat Rumah/Kos']),
      book_title: firstVal_(nv['Judul Buku']),
      tanggal_rencana_kembali: normalizeDateStr_(firstVal_(nv['Tanggal Rencana Kembali'])),
      submitted_at: new Date().toISOString(),
    };
  }

  throw new Error('Objek event onFormSubmit tidak dikenali.');
}

function firstVal_(arr) {
  return arr && arr.length > 0 ? String(arr[0]).trim() : '';
}

function normalizeDateStr_(val) {
  if (!val) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  var parsed = new Date(val);
  if (isNaN(parsed.getTime())) return '';
  var tzDate = Utilities.formatDate(parsed, 'Asia/Makassar', 'yyyy-MM-dd');
  return tzDate;
}
