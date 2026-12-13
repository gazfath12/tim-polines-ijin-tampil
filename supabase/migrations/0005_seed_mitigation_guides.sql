-- PHANDU — deterministic evacuation guidance per Stage (F6).
-- Text is a concise operational summary for the app; it does not replace
-- official instructions from PVMBG, BMKG, BNPB, or local BPBD.

insert into public.mitigation_guides (stage_code, category, title, steps, source)
select seed.stage_code, seed.category, seed.title, seed.steps, seed.source
from (
  values
    (
      'STAGE_1',
      'EARTHQUAKE',
      'Gempa Bumi — Tidak Berpotensi Tsunami',
      jsonb_build_array(
        'Lindungi kepala dan leher, lalu berlindung di bawah meja kokoh.',
        'Jauhi kaca, rak, dan bangunan yang retak.',
        'Setelah guncangan berhenti, keluar dengan tenang dan periksa luka.',
        'Jangan menggunakan lift; waspadai gempa susulan.',
        'Pantau informasi resmi BMKG dan BPBD.'
      ),
      'PVMBG/BNPB'
    ),
    (
      'STAGE_2',
      'EARTHQUAKE',
      'Gempa Bumi — Berpotensi Tsunami',
      jsonb_build_array(
        'Jangan menunggu sirene; segera menjauh dari pantai menuju tempat tinggi.',
        'Ikuti jalur evakuasi tsunami terdekat menuju tempat evakuasi sementara.',
        'Jauhi sungai dan muara karena tsunami dapat masuk melalui aliran sungai.',
        'Bantu anak, lansia, dan penyandang disabilitas.',
        'Jangan kembali ke pantai sampai dinyatakan aman oleh BMKG atau BPBD.'
      ),
      'PVMBG/BNPB'
    ),
    (
      'STAGE_3',
      'VOLCANO',
      'Gunung Api — Normal (Level I)',
      jsonb_build_array(
        'Kenali jalur evakuasi dan titik kumpul terdekat.',
        'Siapkan tas siaga berisi dokumen, obat, air, dan senter.',
        'Jauhi area kawah sesuai rekomendasi PVMBG.',
        'Pantau informasi resmi PVMBG dan BPBD.'
      ),
      'PVMBG/BNPB'
    ),
    (
      'STAGE_4',
      'VOLCANO',
      'Gunung Api — Waspada (Level II)',
      jsonb_build_array(
        'Siapkan tas siaga dan dokumen penting.',
        'Tentukan rute menuju titik kumpul atau barak pengungsian.',
        'Jauhi radius bahaya yang direkomendasikan PVMBG.',
        'Pantau informasi resmi dan ikuti arahan BPBD.',
        'Koordinasikan rencana evakuasi keluarga.'
      ),
      'PVMBG/BNPB'
    ),
    (
      'STAGE_5',
      'VOLCANO',
      'Gunung Api — Waspada (Level II, Turun)',
      jsonb_build_array(
        'Tetap waspada meskipun status aktivitas menurun.',
        'Pertahankan tas siaga dan rencana evakuasi keluarga.',
        'Jauhi radius bahaya yang direkomendasikan PVMBG.',
        'Pantau informasi resmi PVMBG dan BPBD sebelum beraktivitas.'
      ),
      'PVMBG/BNPB'
    ),
    (
      'STAGE_6',
      'VOLCANO',
      'Gunung Api — Siaga (Level III)',
      jsonb_build_array(
        'Kelompok rentan bersiap untuk mengungsi lebih awal.',
        'Siapkan kendaraan, logistik, dan dokumen penting.',
        'Ikuti arahan BPBD menuju barak atau titik kumpul aman.',
        'Jauhi kawasan rawan bencana sesuai rekomendasi PVMBG.',
        'Jangan mendaki atau mendekati puncak.'
      ),
      'PVMBG/BNPB'
    ),
    (
      'STAGE_7',
      'VOLCANO',
      'Gunung Api — Siaga (Level III, Turun)',
      jsonb_build_array(
        'Tetap waspada meskipun status aktivitas menurun.',
        'Pertahankan kesiapan logistik dan rencana evakuasi.',
        'Jauhi kawasan rawan bencana sesuai rekomendasi PVMBG.',
        'Ikuti arahan BPBD sebelum kembali beraktivitas.'
      ),
      'PVMBG/BNPB'
    ),
    (
      'STAGE_8',
      'VOLCANO',
      'Gunung Api — Awas (Level IV)',
      jsonb_build_array(
        'Segera evakuasi ke titik kumpul atau barak pengungsian aman.',
        'Ikuti jalur evakuasi resmi dan jangan melintasi kawasan rawan bencana.',
        'Bawa tas siaga, dokumen, obat, dan kebutuhan kelompok rentan.',
        'Bantu anak, lansia, dan penyandang disabilitas.',
        'Waspadai awan panas, guguran lava, dan banjir lahar.',
        'Jangan kembali sampai status diturunkan secara resmi.'
      ),
      'PVMBG/BNPB'
    )
) as seed(stage_code, category, title, steps, source)
where not exists (
  select 1
  from public.mitigation_guides existing
  where existing.stage_code = seed.stage_code
);
