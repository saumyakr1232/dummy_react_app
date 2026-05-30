# Variables are the inputs to your infrastructure. Defining them here lets you
# reuse the same config for dev/prod by passing different values, instead of
# hardcoding. Override any of these with -var, a .tfvars file, or env vars.

variable "prefix" {
  description = "Short lowercase name prefix applied to every resource. Keeps names unique and grouped."
  type        = string
  default     = "reactaks"
}

variable "location" {
  description = "Azure region to deploy into (e.g. eastus, westeurope, centralindia)."
  type        = string
  default     = "centralindia"
}

variable "node_count" {
  description = "Number of VMs in the AKS default node pool. 2 is plenty for learning."
  type        = number
  default     = 1
}

variable "node_vm_size" {
  description = "VM size for each AKS node. Standard_B2s is cheap and fine for a demo."
  type        = string
  default     = "Standard_B2s"
}
