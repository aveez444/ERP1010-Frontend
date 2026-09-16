// src/documents/components/DocumentFooter.jsx
import React from 'react'

export default function DocumentFooter({ data, preparedBy }) {
  const bankName = data?.bank_name || ''
  const bankAccountName = data?.bank_account_name || ''
  const bankBranch = data?.bank_branch || ''
  const bankAccountNumber = data?.bank_account_number || ''
  const bankIfsc = data?.bank_ifsc || ''
  const bankMicr = data?.bank_micr || ''
  const companyName = data?.company_name || ''
  const accentColor = data?.accent_color || '#122C41'

  const hasBankDetails = Boolean(bankName || bankAccountNumber || bankAccountName)

  return (
    <div className="doc-footer-wrapper avoid-page-break" style={{ marginTop: '24px', paddingTop: '14px', borderTop: '1px solid #cbd5e1' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
        {/* Bank Details */}
        {hasBankDetails ? (
          <div style={{ flex: 1.2, backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
            <h4 style={{ margin: '0 0 6px 0', fontSize: '9pt', fontWeight: 700, color: accentColor, textTransform: 'uppercase' }}>
              Bank Details for Payment
            </h4>
            <table style={{ width: '100%', fontSize: '8.5pt', borderCollapse: 'collapse' }}>
              <tbody>
                {bankAccountName && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '2px 0', width: '100px' }}>Account Name:</td>
                    <td style={{ fontWeight: 600, color: '#1e293b' }}>{bankAccountName}</td>
                  </tr>
                )}
                {bankName && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '2px 0' }}>Bank Name:</td>
                    <td style={{ fontWeight: 600, color: '#1e293b' }}>{bankName}</td>
                  </tr>
                )}
                {bankBranch && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '2px 0' }}>Branch:</td>
                    <td>{bankBranch}</td>
                  </tr>
                )}
                {bankAccountNumber && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '2px 0' }}>Account No:</td>
                    <td style={{ fontWeight: 700, color: '#0f172a' }}>{bankAccountNumber}</td>
                  </tr>
                )}
                {bankIfsc && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '2px 0' }}>IFSC Code:</td>
                    <td style={{ fontWeight: 600, color: '#1e293b' }}>{bankIfsc}</td>
                  </tr>
                )}
                {bankMicr && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '2px 0' }}>MICR Code:</td>
                    <td>{bankMicr}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ flex: 1.2 }}></div>
        )}

        {/* Signatures */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', textAlign: 'right' }}>
          <div style={{ fontSize: '9pt', fontWeight: 700, color: '#1e293b' }}>
            For {companyName ? companyName.toUpperCase() : 'THE COMPANY'}
          </div>

          <div style={{ marginTop: '40px' }}>
            {preparedBy && (
              <div style={{ fontSize: '8.5pt', color: '#64748b', marginBottom: '4px' }}>
                Prepared By: <strong>{preparedBy}</strong>
              </div>
            )}
            <div style={{ borderTop: '1.5px solid #94a3b8', paddingTop: '4px', fontSize: '9pt', fontWeight: 700, color: '#0f172a', display: 'inline-block', minWidth: '160px' }}>
              Authorized Signatory
            </div>
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: '16px', fontSize: '7.5pt', color: '#94a3b8' }}>
        This is a computer-generated document. No signature is required.
      </div>
    </div>
  )
}
