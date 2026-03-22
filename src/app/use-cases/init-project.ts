import { initProject, type InitProjectInput } from '../../modules/project/init-service.js'

export async function runInitProject(input: InitProjectInput) {
  return initProject(input)
}
