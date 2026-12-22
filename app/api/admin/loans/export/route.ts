import { NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/admin';

function escapeCsvCell(value: string | null | undefined): string {
  const str = String(value ?? '');
  // Cegah injeksi formula spreadsheet (=, +, -, @)
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  const supabase = createSupabaseServiceClient();
  const { data: loans, error } = await supabase
    .from('loans')
    .select('*, book:books(judul, lokasi_rak)')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const headers = [
    'ID Pinjaman',
    'Kode Pengajuan',
    'Nama Peminjam',
    'No HP (Normal)',
    'Alamat',
    'Judul Buku',
    'Status',
    'Rencana Kembali',
    'Serah Terima',
    'Jatuh Tempo',
    'Kembali Aktual',
    'Kondisi Kembali',
    'Catatan Admin',
    'Dibuat Pada',
  ];

  const rows = (loans ?? []).map((loan) => {
    const book = Array.isArray(loan.book) ? loan.book[0] : loan.book;
    return [
      escapeCsvCell(loan.id),
      escapeCsvCell(loan.kode_pengajuan),
      escapeCsvCell(loan.nama_peminjam),
      escapeCsvCell(loan.no_hp_normal),
      escapeCsvCell(loan.alamat),
      escapeCsvCell(book?.judul ?? ''),
      escapeCsvCell(loan.status),
      escapeCsvCell(loan.tanggal_rencana_kembali),
      escapeCsvCell(loan.tanggal_serah_terima),
      escapeCsvCell(loan.tanggal_jatuh_tempo),
      escapeCsvCell(loan.tanggal_kembali_aktual),
      escapeCsvCell(loan.kondisi_kembali),
      escapeCsvCell(loan.catatan_admin),
      escapeCsvCell(loan.created_at),
    ].join(',');
  });

  const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="lapak-baca-peminjaman-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
