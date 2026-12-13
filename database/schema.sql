CREATE TABLE `users` (
  `id_user` int(11) NOT NULL AUTO_INCREMENT,
  `nama` varchar(100) NOT NULL,
  `username` varchar(50) NOT NULL,
  `email` varchar(150) DEFAULT NULL,
  `nip` varchar(30) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','operator','kepsek') NOT NULL,
  `status_aktif` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `foto_profil` varchar(255) DEFAULT NULL,
  `last_login` timestamp NULL DEFAULT NULL,
  `status` enum('aktif','nonaktif') NOT NULL DEFAULT 'aktif',
  `wajib_ganti_password` tinyint(1) NOT NULL DEFAULT 0,
  `kepsek_aktif_flag` tinyint(4) GENERATED ALWAYS AS (case when `role` = 'kepsek' and `status_aktif` = 1 then 1 else NULL end) VIRTUAL,
  PRIMARY KEY (`id_user`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `unique_email` (`email`),
  UNIQUE KEY `uq_kepsek_aktif` (`kepsek_aktif_flag`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `periode_seleksi` (
  `id_periode` int(11) NOT NULL AUTO_INCREMENT,
  `tahun_ajaran` varchar(20) NOT NULL,
  `kuota_kelas_digital` int(11) NOT NULL,
  `status_periode` enum('aktif','ditutup') DEFAULT 'aktif',
  `tanggal_mulai` date DEFAULT NULL,
  `tanggal_selesai` date DEFAULT NULL,
  `status_penyelesaian` enum('selesai','belum_selesai') DEFAULT 'belum_selesai',
  PRIMARY KEY (`id_periode`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `siswa` (
  `id_siswa` int(11) NOT NULL AUTO_INCREMENT,
  `id_periode` int(11) NOT NULL,
  `nisn` varchar(20) DEFAULT NULL,
  `nama` varchar(100) NOT NULL,
  `jenis_kelamin` enum('L','P') DEFAULT NULL,
  `sekolah_asal` varchar(100) DEFAULT NULL,
  `pekerjaan_ayah` varchar(100) DEFAULT NULL,
  `pekerjaan_ibu` varchar(100) DEFAULT NULL,
  `status_pip_pkh` tinyint(1) DEFAULT 0,
  `status_penerimaan` enum('belum_diproses','diterima','tidak_diterima') NOT NULL DEFAULT 'belum_diproses',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_siswa`),
  UNIQUE KEY `unique_nisn_periode` (`nisn`,`id_periode`),
  UNIQUE KEY `uq_siswa_nisn_periode` (`nisn`,`id_periode`),
  KEY `siswa_ibfk_1` (`id_periode`),
  CONSTRAINT `siswa_ibfk_1` FOREIGN KEY (`id_periode`) REFERENCES `periode_seleksi` (`id_periode`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `kriteria` (
  `id_kriteria` int(11) NOT NULL AUTO_INCREMENT,
  `id_periode` int(11) NOT NULL,
  `nama_kriteria` varchar(100) NOT NULL,
  `jenis` enum('benefit','cost') NOT NULL,
  `keterangan` text DEFAULT NULL,
  PRIMARY KEY (`id_kriteria`),
  KEY `kriteria_ibfk_1` (`id_periode`),
  CONSTRAINT `kriteria_ibfk_1` FOREIGN KEY (`id_periode`) REFERENCES `periode_seleksi` (`id_periode`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `akun_siswa` (
  `id_akun_siswa` int(11) NOT NULL AUTO_INCREMENT,
  `id_siswa` int(11) NOT NULL,
  `username` varchar(20) NOT NULL,
  `password` varchar(255) NOT NULL,
  `wajib_ganti_password` tinyint(1) NOT NULL DEFAULT 1,
  `status_akun` enum('aktif','nonaktif') NOT NULL DEFAULT 'aktif',
  `status_minat` enum('belum_respon','berminat','tidak_berminat') NOT NULL DEFAULT 'belum_respon',
  `tanggal_respon_minat` datetime DEFAULT NULL,
  `status_konfirmasi` enum('belum','menerima','mengundurkan_diri') NOT NULL DEFAULT 'belum',
  `tanggal_konfirmasi` datetime DEFAULT NULL,
  `catatan_operator` varchar(255) DEFAULT NULL,
  `last_login` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `password_awal_enc` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id_akun_siswa`),
  UNIQUE KEY `uq_akun_siswa_siswa` (`id_siswa`),
  KEY `idx_akun_siswa_username` (`username`),
  CONSTRAINT `fk_akun_siswa_siswa` FOREIGN KEY (`id_siswa`) REFERENCES `siswa` (`id_siswa`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `bobot_kriteria` (
  `id_bobot` int(11) NOT NULL AUTO_INCREMENT,
  `id_kriteria` int(11) NOT NULL,
  `id_periode` int(11) NOT NULL,
  `nilai_bobot` decimal(6,4) NOT NULL,
  `nilai_dfc` decimal(6,4) DEFAULT NULL,
  `tanggal_hitung` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_bobot`),
  KEY `bobot_kriteria_ibfk_1` (`id_kriteria`),
  KEY `bobot_kriteria_ibfk_2` (`id_periode`),
  CONSTRAINT `bobot_kriteria_ibfk_1` FOREIGN KEY (`id_kriteria`) REFERENCES `kriteria` (`id_kriteria`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `bobot_kriteria_ibfk_2` FOREIGN KEY (`id_periode`) REFERENCES `periode_seleksi` (`id_periode`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `hasil_waspas` (
  `id_hasil` int(11) NOT NULL AUTO_INCREMENT,
  `id_siswa` int(11) NOT NULL,
  `id_periode` int(11) NOT NULL,
  `nilai_wsm` decimal(8,5) DEFAULT NULL,
  `nilai_wpm` decimal(8,5) DEFAULT NULL,
  `nilai_akhir_q` decimal(8,5) DEFAULT NULL,
  `ranking` int(11) DEFAULT NULL,
  `status_final` enum('rekomendasi','final') DEFAULT 'rekomendasi',
  `tanggal_hitung` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_hasil`),
  KEY `hasil_waspas_ibfk_1` (`id_siswa`),
  KEY `hasil_waspas_ibfk_2` (`id_periode`),
  CONSTRAINT `hasil_waspas_ibfk_1` FOREIGN KEY (`id_siswa`) REFERENCES `siswa` (`id_siswa`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `hasil_waspas_ibfk_2` FOREIGN KEY (`id_periode`) REFERENCES `periode_seleksi` (`id_periode`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `log_aktivitas` (
  `id_log` int(11) NOT NULL AUTO_INCREMENT,
  `id_user` int(11) DEFAULT NULL,
  `role_log` varchar(20) DEFAULT NULL,
  `aktivitas` varchar(255) NOT NULL,
  `waktu` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_log`),
  KEY `log_aktivitas_ibfk_1` (`id_user`),
  CONSTRAINT `log_aktivitas_ibfk_1` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `nilai_siswa` (
  `id_nilai` int(11) NOT NULL AUTO_INCREMENT,
  `id_siswa` int(11) NOT NULL,
  `id_kriteria` int(11) NOT NULL,
  `nilai_mentah` decimal(5,2) NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_nilai`),
  UNIQUE KEY `unique_siswa_kriteria` (`id_siswa`,`id_kriteria`),
  KEY `nilai_siswa_ibfk_2` (`id_kriteria`),
  CONSTRAINT `nilai_siswa_ibfk_1` FOREIGN KEY (`id_siswa`) REFERENCES `siswa` (`id_siswa`) ON DELETE CASCADE,
  CONSTRAINT `nilai_siswa_ibfk_2` FOREIGN KEY (`id_kriteria`) REFERENCES `kriteria` (`id_kriteria`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `pengingat_periode` (
  `id_pengingat` int(11) NOT NULL AUTO_INCREMENT,
  `id_periode` int(11) NOT NULL,
  `id_user` int(11) NOT NULL,
  `tanggal_kirim` date NOT NULL,
  `sisa_hari` int(11) NOT NULL,
  `dibuat_pada` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_pengingat`),
  UNIQUE KEY `uq_pengingat_harian` (`id_periode`,`id_user`,`tanggal_kirim`),
  KEY `fk_pengingat_periode_user` (`id_user`),
  CONSTRAINT `fk_pengingat_periode_periode` FOREIGN KEY (`id_periode`) REFERENCES `periode_seleksi` (`id_periode`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pengingat_periode_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `perbandingan_fucom` (
  `id_perbandingan` int(11) NOT NULL AUTO_INCREMENT,
  `id_periode` int(11) NOT NULL,
  `nama_responden` varchar(100) NOT NULL,
  `id_kriteria_asal` int(11) NOT NULL,
  `id_kriteria_pembanding` int(11) NOT NULL,
  `peringkat_asal` int(11) NOT NULL,
  `nilai_perbandingan` decimal(3,1) NOT NULL,
  PRIMARY KEY (`id_perbandingan`),
  KEY `perbandingan_fucom_ibfk_1` (`id_periode`),
  KEY `perbandingan_fucom_ibfk_2` (`id_kriteria_asal`),
  KEY `perbandingan_fucom_ibfk_3` (`id_kriteria_pembanding`),
  CONSTRAINT `perbandingan_fucom_ibfk_1` FOREIGN KEY (`id_periode`) REFERENCES `periode_seleksi` (`id_periode`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `perbandingan_fucom_ibfk_2` FOREIGN KEY (`id_kriteria_asal`) REFERENCES `kriteria` (`id_kriteria`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `perbandingan_fucom_ibfk_3` FOREIGN KEY (`id_kriteria_pembanding`) REFERENCES `kriteria` (`id_kriteria`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
