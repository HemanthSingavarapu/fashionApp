import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { showAtelierPrompt } from '../components/AtelierPrompt';
import { APP_CONFIG, formatINR, formatStatusLabel } from '../constants/config';
import { Order } from '../types';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildInvoiceHtml(order: Order): string {
  const designName = escapeHtml(
    order.design?.name || order.customDesignName || 'Custom Bespoke Blouse'
  );
  const totalAmount = Number(order.amount || 0);
  const paidAmount =
    order.paidAmount != null
      ? Number(order.paidAmount)
      : order.paymentType === 'ADVANCE_20'
      ? Math.round(totalAmount * 0.2)
      : totalAmount;
  const balanceAmount =
    order.balanceAmount != null
      ? Number(order.balanceAmount)
      : Math.max(0, totalAmount - paidAmount);

  let createdDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  if (order.createdAt) {
    const parsed = new Date(order.createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      createdDate = parsed.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
  }

  const isSample =
    order.measurementType === 'SAMPLE_BLOUSE' ||
    Boolean(order.specialInstructions?.includes('SAMPLE BLOUSE'));

  const measurementRows = isSample
    ? `<tr><td colspan="2" style="padding:10px 12px;color:#8A5A1A;background:#FFF9EE;border-radius:6px;"><strong>Sample Blouse Sent for Fit</strong>${
        order.sampleBlouseNotes ? ` — ${escapeHtml(order.sampleBlouseNotes)}` : ''
      }</td></tr>`
    : order.measurement
    ? `
      <tr>
        <td style="padding:7px 12px;border-bottom:1px solid #F0E4E7;">Bust: <strong>${escapeHtml(String(order.measurement.bust ?? '-'))} in</strong></td>
        <td style="padding:7px 12px;border-bottom:1px solid #F0E4E7;">Waist: <strong>${escapeHtml(String(order.measurement.waist ?? '-'))} in</strong></td>
      </tr>
      <tr>
        <td style="padding:7px 12px;border-bottom:1px solid #F0E4E7;">Shoulder: <strong>${escapeHtml(String(order.measurement.shoulder ?? '-'))} in</strong></td>
        <td style="padding:7px 12px;border-bottom:1px solid #F0E4E7;">Blouse Length: <strong>${escapeHtml(String(order.measurement.blouseLength ?? '-'))} in</strong></td>
      </tr>
      <tr>
        <td style="padding:7px 12px;border-bottom:1px solid #F0E4E7;">Sleeve Length: <strong>${escapeHtml(String(order.measurement.sleeveLength ?? '-'))} in</strong></td>
        <td style="padding:7px 12px;border-bottom:1px solid #F0E4E7;">Armhole: <strong>${escapeHtml(String(order.measurement.armhole ?? '-'))} in</strong></td>
      </tr>
      <tr>
        <td style="padding:7px 12px;">Front Neck: <strong>${escapeHtml(String(order.measurement.frontNeck ?? '-'))} in</strong></td>
        <td style="padding:7px 12px;">Back Neck: <strong>${escapeHtml(String(order.measurement.backNeck ?? '-'))} in</strong></td>
      </tr>
    `
    : `<tr><td colspan="2" style="padding:10px 12px;color:#6E5F63;">Fit details recorded with atelier</td></tr>`;

  const customerName = escapeHtml(order.user?.name || 'Valued Customer');
  const customerEmail = escapeHtml(order.user?.email || '');
  const customerMobile = escapeHtml(order.user?.mobile || '');
  const rawAddress = order.deliveryAddress || 'Address provided at checkout';
  const addressHasRecipient = rawAddress.includes(' — ');
  const deliveryAddress = escapeHtml(rawAddress);
  const txnRef = escapeHtml(order.transactionNumber || 'Pending');
  const customDetails = escapeHtml(
    order.customDesignDetails ||
      'Custom tailored & hand-finished at Ammaji Fashions Atelier'
  );
  const transitLabel =
    order.courierOption === 'BOUTIQUE'
      ? 'Doorstep Pickup & Drop'
      : 'Self Courier / Drop at Shop';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>Ammaji-Fashions-Invoice-${escapeHtml(order.orderNumber)}</title>
      <style>
        * { box-sizing: border-box; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
          color: #2B1D1F;
          background: #FFFBF7;
          padding: 28px;
          margin: 0;
        }
        .sheet {
          max-width: 720px;
          margin: 0 auto;
          background: #FFFFFF;
          border: 1px solid #EFDFE3;
          border-radius: 16px;
          padding: 28px;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 2px solid #D4B05E;
          padding-bottom: 18px;
          margin-bottom: 22px;
        }
        .brandRow { display: flex; align-items: center; gap: 12px; }
        .crest {
          width: 48px;
          height: 48px;
          border-radius: 24px;
          background: #FBF0F3;
          border: 2px solid #D4B05E;
          color: #9A435C;
          font-family: Georgia, serif;
          font-size: 19px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .brand { color: #9A435C; font-family: Georgia, serif; font-size: 24px; font-weight: 700; margin: 0; }
        .sub { color: #756267; font-size: 11.5px; margin-top: 3px; }
        .badge {
          background: #FBF0F3;
          color: #9A435C;
          border: 1px solid #E5B9C6;
          padding: 5px 12px;
          border-radius: 999px;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.8px;
          display: inline-block;
        }
        .grid { display: flex; justify-content: space-between; gap: 14px; margin-bottom: 20px; }
        .box { flex: 1; background: #FFF8F5; border: 1px solid #F0E4E7; padding: 14px; border-radius: 10px; }
        .box h4 { margin: 0 0 8px 0; font-size: 10.5px; text-transform: uppercase; letter-spacing: 1px; color: #9A435C; }
        .box p { margin: 3px 0; font-size: 12.5px; line-height: 1.45; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th {
          background: #6E1D33;
          color: #FFFFFF;
          padding: 10px 12px;
          text-align: left;
          font-size: 11.5px;
          text-transform: uppercase;
          letter-spacing: 0.6px;
        }
        .totals {
          width: 310px;
          margin-left: auto;
          margin-top: 18px;
          background: #FFFBF7;
          border: 1px solid #EFDFE3;
          border-radius: 10px;
          padding: 12px 16px;
        }
        .totals div { display: flex; justify-content: space-between; margin: 6px 0; font-size: 12.5px; gap: 10px; }
        .grand {
          font-size: 15px;
          font-weight: 700;
          color: #9A435C;
          border-top: 1px dashed #DEC4CB;
          padding-top: 8px;
          margin-top: 8px;
        }
        .note {
          margin-top: 14px;
          background: #FCF6E8;
          border: 1px solid #EBD7A4;
          border-radius: 8px;
          padding: 9px 12px;
          font-size: 11.5px;
          color: #6B5320;
        }
        .footer {
          margin-top: 24px;
          text-align: center;
          font-size: 11px;
          color: #756267;
          border-top: 1px solid #F0E4E7;
          padding-top: 14px;
          line-height: 1.6;
        }
        @media print {
          body { background: #FFFFFF; padding: 0; }
          .sheet { border: none; border-radius: 0; }
        }
      </style>
    </head>
    <body>
      <div class="sheet">
        <div class="header">
          <div class="brandRow">
            <div class="crest">AF</div>
            <div>
              <h1 class="brand">${escapeHtml(APP_CONFIG.brandName)}</h1>
              <div class="sub">${escapeHtml(APP_CONFIG.tagline)} • ${escapeHtml(APP_CONFIG.location)}</div>
              <div class="sub">${escapeHtml(APP_CONFIG.address)} • WhatsApp: +${escapeHtml(APP_CONFIG.boutiquePhone)}</div>
            </div>
          </div>
          <div style="text-align:right;">
            <div class="badge">ORDER INVOICE</div>
            <div style="font-size:14px;margin-top:7px;font-weight:700;color:#2B1D1F;">#${escapeHtml(order.orderNumber)}</div>
            <div class="sub">Date: ${escapeHtml(createdDate)}</div>
          </div>
        </div>

        <div class="grid">
          <div class="box">
            <h4>Customer & Delivery Details</h4>
            ${addressHasRecipient ? '' : `<p><strong>${customerName}</strong></p>`}
            ${customerEmail ? `<p>${customerEmail}</p>` : ''}
            ${!addressHasRecipient && customerMobile ? `<p>${customerMobile}</p>` : ''}
            <p>${deliveryAddress}</p>
          </div>
          <div class="box">
            <h4>Order & Payment Summary</h4>
            <p>Order Status: <strong>${escapeHtml(formatStatusLabel(order.orderStatus))}</strong></p>
            <p>Payment Mode: <strong>${order.paymentType === 'ADVANCE_20' ? '20% Advance' : 'Full Payment'}</strong></p>
            <p>Payment Status: <strong>${escapeHtml(formatStatusLabel(order.paymentStatus))}</strong></p>
            <p>Transaction Ref: <strong>${txnRef}</strong></p>
            <p>Fabric Transit: <strong>${escapeHtml(transitLabel)}</strong></p>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Item Description</th>
              <th style="text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding:12px;border-bottom:1px solid #F0E4E7;">
                <strong>${designName}</strong><br />
                <span style="font-size:11.5px;color:#6E5F63;">${customDetails}</span>
              </td>
              <td style="padding:12px;text-align:right;border-bottom:1px solid #F0E4E7;font-weight:700;white-space:nowrap;">
                ${formatINR(totalAmount)}
              </td>
            </tr>
          </tbody>
        </table>

        <div style="margin-top:20px;">
          <h4 style="color:#9A435C;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px 0;">Fit & Measurement Details</h4>
          <table style="border:1px solid #F0E4E7;border-radius:8px;">
            <tbody>${measurementRows}</tbody>
          </table>
        </div>

        <div class="totals">
          <div><span>Total Stitching Value</span><strong>${formatINR(totalAmount)}</strong></div>
          <div><span>Courier Charges</span><strong style="color:#92400E;">Excluded</strong></div>
          <div><span>Amount Paid (${order.paymentType === 'ADVANCE_20' ? '20% Advance' : 'Full'})</span><strong style="color:#1E7A3E;">${formatINR(paidAmount)}</strong></div>
          <div class="grand"><span>Balance Due</span><span>${formatINR(balanceAmount)}</span></div>
        </div>

        <div class="note">
          <strong>Note:</strong> Courier charges are excluded from the stitching price. We will share the courier copy / tracking receipt with you once your blouse is dispatched.
        </div>

        <div class="footer">
          Thank you for trusting <strong>${escapeHtml(APP_CONFIG.brandName)}</strong> with your special saree!<br />
          This is a computer-generated invoice for your custom stitching order.<br />
          Support & Updates on WhatsApp: +${escapeHtml(APP_CONFIG.boutiquePhone)}
        </div>
      </div>
    </body>
    </html>
  `;
}

export async function downloadAndShareInvoice(order: Order): Promise<void> {
  try {
    const html = buildInvoiceHtml(order);

    if (Platform.OS === 'web') {
      const win = typeof window !== 'undefined' ? window.open('', '_blank', 'width=820,height=900') : null;
      if (win) {
        win.document.open();
        win.document.write(html);
        win.document.close();
        win.focus();
        setTimeout(() => {
          try {
            win.print();
          } catch {
            // user can press Ctrl/Cmd+P manually
          }
        }, 300);
        return;
      }
      await Print.printAsync({ html });
      return;
    }

    // On Android, Print.printAsync opens the native "Save as PDF" dialog directly,
    // avoiding Expo Go's FileProvider restriction ("Not allowed to read file under given URL").
    if (Platform.OS === 'android') {
      await Print.printAsync({ html });
      return;
    }

    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      try {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Save or Share Invoice #${order.orderNumber}`,
          UTI: 'com.adobe.pdf',
        });
        return;
      } catch (shareErr) {
        console.warn('Sharing fallback to Print:', shareErr);
      }
    }

    await Print.printAsync({ html });
  } catch (err) {
    console.warn('Invoice PDF error:', err);
    showAtelierPrompt('Invoice Error', 'Could not generate invoice PDF right now. Please try again.');
  }
}
