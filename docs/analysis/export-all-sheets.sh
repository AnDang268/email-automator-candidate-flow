#!/bin/bash

echo "📥 Exporting all 15 sheets from Excel..."

npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Internet, vien thong" --output "sheet_01_Internet_vien_thong.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Email Tflexvn" --output "sheet_02_Email_Tflexvn.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Server" --output "sheet_03_Server.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Tai san so" --output "sheet_04_Tai_san_so.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Website  Domain" --output "sheet_05_Website_Domain.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Misa Amis" --output "sheet_06_Misa_Amis.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Workspace" --output "sheet_07_Workspace.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Email KTT" --output "sheet_08_Email_KTT.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Laptops, PC" --output "sheet_09_Laptops_PC.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Mobiles" --output "sheet_10_Mobiles.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "SIMs" --output "sheet_11_SIMs.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Thiết bị phòng họp" --output "sheet_12_Thiet_bi_phong_hop.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Printers" --output "sheet_13_Printers.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Camera" --output "sheet_14_Camera.csv"
npx -y xlsx-cli "KTT-IT-Works Management.xlsx" --sheet "Ân Mua thiết bị" --output "sheet_15_An_Mua_thiet_bi.csv"

echo "✅ Export complete!"
ls -lh sheet_*.csv | awk '{print $9, $5}'