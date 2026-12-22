FROM mcr.microsoft.com/dotnet/sdk:10.0.405 AS development
WORKDIR /app
ENV DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1 ASPNETCORE_HTTP_PORTS=8080
RUN git --version && mkdir -p /data && chown app:app /app /data
USER app
COPY --chown=app:app *.slnx *.props global.json ./
COPY --chown=app:app src/UaiTatu.Core/*.csproj src/UaiTatu.Core/packages.lock.json src/UaiTatu.Core/
COPY --chown=app:app src/UaiTatu.Infrastructure/*.csproj src/UaiTatu.Infrastructure/packages.lock.json src/UaiTatu.Infrastructure/
COPY --chown=app:app src/UaiTatu.Api/*.csproj src/UaiTatu.Api/packages.lock.json src/UaiTatu.Api/
COPY --chown=app:app tests/UaiTatu.Tests/*.csproj tests/UaiTatu.Tests/packages.lock.json tests/UaiTatu.Tests/
RUN dotnet restore --locked-mode
COPY --chown=app:app . .
EXPOSE 8080
CMD ["dotnet","run","--project","src/UaiTatu.Api","--no-restore"]

FROM development AS publish
RUN dotnet publish src/UaiTatu.Api --no-restore -c Release -o /app/out

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS release
RUN apt-get update && apt-get install -y --no-install-recommends git curl ca-certificates \
    && apt-get clean && mkdir -p /data /home/app/.aspnet && chown app:app /data /home/app/.aspnet
WORKDIR /app
COPY --from=publish /app/out/ .
USER app
EXPOSE 8080
CMD ["dotnet","UaiTatu.Api.dll"]

# Bake always runs this stage for the .NET suite, even on a cache hit.
FROM development AS audit
RUN dotnet restore --locked-mode --force --no-http-cache

# The production entry point refuses to run without the private database and both Apps.
FROM release AS railway
ENV UAITATU_PROFILE=railway ASPNETCORE_ENVIRONMENT=Production TRAMA_SECURE_COOKIE=true \
    Logging__LogLevel__Microsoft=Warning PORT=8080
CMD ["dotnet","UaiTatu.Api.dll","--railway"]
