// Local builds use only Docker's own cache. CI supplies read or write.
variable "CACHE_CI" {
  default = "off"
}

group "default" {
  targets = ["back", "front", "ui", "git-local"]
}

target "back" {
  context = "./back"
  target = "audit"
  no-cache-filter = ["audit"]
  tags = ["uaitatu-ci-back:latest"]
  cache-from = CACHE_CI != "off" ? ["type=gha,scope=uaitatu-back-v1"] : []
}

target "git-local" {
  inherits = ["back"]
  target = "release"
  tags = ["uaitatu-ci-quadros-git-local:latest"]
  cache-to = CACHE_CI == "write" ? ["type=gha,scope=uaitatu-back-v1,mode=max,ignore-error=true"] : []
}

target "front" {
  context = "./front"
  target = "development"
  tags = ["uaitatu-ci-front:latest"]
  cache-from = CACHE_CI != "off" ? ["type=gha,scope=uaitatu-front-v1"] : []
}

target "ui" {
  inherits = ["front"]
  target = "browser"
  no-cache-filter = ["publish"]
  tags = ["uaitatu-ci-quadros-ui:latest"]
  cache-to = CACHE_CI == "write" ? ["type=gha,scope=uaitatu-front-v1,mode=max,ignore-error=true"] : []
}
