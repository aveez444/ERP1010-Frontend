// pages/manager/projects/CreateProject.jsx
import { useNavigate } from 'react-router-dom'
import CreateProjectModal from '../../../components/modals/CreateProjectModal'

export default function CreateProject() {
  const navigate = useNavigate()

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <CreateProjectModal
        open={true}
        onClose={() => navigate('/manager/projects/list')}
        onSuccess={(newProject) => {
          if (newProject?.id) {
            navigate(`/manager/projects/${newProject.id}`)
          } else {
            navigate('/manager/projects/list')
          }
        }}
      />
    </div>
  )
}