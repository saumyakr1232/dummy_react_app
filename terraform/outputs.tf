# Outputs are values Terraform prints after `apply` (and you can query later with
# `terraform output <name>`). We surface exactly the values the later steps need:
# what to feed `az aks get-credentials`, and where to push/pull the image.

output "resource_group" {
  description = "Resource group name — pass to az aks get-credentials."
  value       = azurerm_resource_group.main.name
}

output "aks_cluster_name" {
  description = "AKS cluster name — pass to az aks get-credentials."
  value       = azurerm_kubernetes_cluster.main.name
}

output "acr_name" {
  description = "Registry name — pass to az acr build / az acr login."
  value       = azurerm_container_registry.main.name
}

output "acr_login_server" {
  description = "Full registry hostname — this is the image prefix in your k8s Deployment."
  value       = azurerm_container_registry.main.login_server
}
