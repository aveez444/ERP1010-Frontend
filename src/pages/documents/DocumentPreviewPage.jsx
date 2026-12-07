// src/pages/documents/DocumentPreviewPage.jsx
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import DocumentLayout from '../../documents/components/DocumentLayout'
import QuotationDocument from '../../documents/quotation/QuotationDocument'
import ProformaDocument from '../../documents/proforma/ProformaDocument'
import OrderAcknowledgementDocument from '../../documents/oa/OrderAcknowledgementDocument'
import InvoiceDocument from '../../documents/invoice/InvoiceDocument'
import CertificateDocument from '../../documents/quality/CertificateDocument'
import InspectionReportDocument from '../../documents/quality/InspectionReportDocument'

export default function DocumentPreviewPage() {
  const { type, id } = useParams()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [documentData, setDocumentData] = useState(null)

  const docTypeLower = (type || 'quotation').toLowerCase()

  useEffect(() => {
    let isMounted = true
    setLoading(true)
    setError(null)

    // Match backend endpoint url format
    let endpoint = ''
    if (docTypeLower === 'quotation') {
      endpoint = `/documents/quotation/${id}/data/`
    } else if (docTypeLower === 'proforma') {
      endpoint = `/documents/proforma/${id}/data/`
    } else if (docTypeLower === 'oa' || docTypeLower === 'order-acknowledgement') {
      endpoint = `/documents/oa/${id}/data/`
    } else if (docTypeLower === 'invoice' || docTypeLower === 'tax-invoice') {
      endpoint = `/documents/invoice/${id}/data/`
    } else if (docTypeLower === 'qc-certificate') {
      endpoint = `/quality/certificates/${id}/data/`
    } else if (docTypeLower === 'qc-report') {
      endpoint = `/quality/lots/${id}/report-data/`
    } else {
      endpoint = `/documents/${docTypeLower}/${id}/data/`
    }

    api.get(endpoint)
      .then((res) => {
        if (isMounted) {
          setDocumentData(res.data)
          setLoading(false)
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error('Failed to load document data:', err)
          setError(err.response?.data?.error || err.message || 'Failed to load document data from server.')
          setLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [type, id])

  const handleBack = () => {
    navigate(-1)
  }

  const getTitle = () => {
    if (docTypeLower === 'quotation') return 'Quotation Preview'
    if (docTypeLower === 'proforma') return 'Proforma Invoice Preview'
    if (docTypeLower === 'oa' || docTypeLower === 'order-acknowledgement') return 'Order Acknowledgement Preview'
    if (docTypeLower === 'invoice' || docTypeLower === 'tax-invoice') return 'Tax Invoice Preview'
    if (docTypeLower === 'qc-certificate') return 'Test Certificate'
    if (docTypeLower === 'qc-report') return 'Inspection Report'
    return 'Document Preview'
  }

  const renderDocument = () => {
    if (loading) {
      return (
        <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
          <div style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>Loading document...</div>
          <div style={{ fontSize: '13px' }}>Fetching clean payload from backend</div>
        </div>
      )
    }

    if (error) {
      return (
        <div style={{ padding: '40px 20px', textAlign: 'center' }}>
          <div style={{ color: '#ef4444', fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>
            Document Load Error
          </div>
          <div style={{ color: '#64748b', fontSize: '14px', marginBottom: '20px' }}>{error}</div>
          <button
            onClick={handleBack}
            style={{
              backgroundColor: '#334155',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              padding: '8px 16px',
              cursor: 'pointer'
            }}
          >
            Go Back
          </button>
        </div>
      )
    }

    if (docTypeLower === 'quotation') {
      return <QuotationDocument data={documentData} />
    } else if (docTypeLower === 'proforma') {
      return <ProformaDocument data={documentData} />
    } else if (docTypeLower === 'oa' || docTypeLower === 'order-acknowledgement') {
      return <OrderAcknowledgementDocument data={documentData} />
    } else if (docTypeLower === 'invoice' || docTypeLower === 'tax-invoice') {
      return <InvoiceDocument data={documentData} />
    } else if (docTypeLower === 'qc-certificate') {
      return <CertificateDocument data={documentData} />
    } else if (docTypeLower === 'qc-report') {
      return <InspectionReportDocument data={documentData} />
    }

    return <QuotationDocument data={documentData} />
  }

  return (
    <DocumentLayout title={getTitle()} onBack={handleBack}>
      {renderDocument()}
    </DocumentLayout>
  )
}
