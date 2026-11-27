$java = "C:\Program Files\Java\jdk-21\bin\java.exe"
$baseDir = "C:\Users\Jawahar\IdeaProjects\Multivendor_E_Commerce"

Write-Host "Starting Eureka Service Registry (:8761)..."
$p0 = Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\service-registry\target\service-registry-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir\service-registry" -PassThru
Start-Sleep -Seconds 8

Write-Host "Starting User Service (:8081)..."
$p1 = Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\user-service\target\user-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir\user-service" -PassThru

Write-Host "Starting Vendor Service (:8082)..."
$p2 = Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\vendor-service\target\vendor-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir\vendor-service" -PassThru

Write-Host "Starting Product Catalog Service (:8083)..."
$p3 = Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\product-catalog-service\target\product-catalog-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir\product-catalog-service" -PassThru

Write-Host "Starting Cart Service (:8085)..."
$p4 = Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\cart-service\target\cart-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir\cart-service" -PassThru

Write-Host "Starting Order Fulfilment Service (:8086)..."
$p5 = Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\order-fulfilment-service\target\order-fulfilment-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir\order-fulfilment-service" -PassThru

Write-Host "Starting Payment Settlement Service (:8087)..."
$p6 = Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\payment-settlement-service\target\payment-settlement-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir\payment-settlement-service" -PassThru

Write-Host "Starting Seetu Service (:8089)..."
$p7 = Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\seetu-service\target\seetu-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir\seetu-service" -PassThru

Write-Host "Starting Dispute Service (:8088)..."
$p9 = Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\dispute-service\target\dispute-service-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir\dispute-service" -PassThru

Start-Sleep -Seconds 8

Write-Host "Starting API Gateway (:8080)..."
$p8 = Start-Process -FilePath $java -ArgumentList "-jar", "$baseDir\api-gateway\target\api-gateway-1.0.0-SNAPSHOT.jar" -WorkingDirectory "$baseDir\api-gateway" -PassThru

Write-Host "All microservices running. Holding session."
Wait-Process -Id $p8.Id, $p0.Id, $p1.Id, $p2.Id, $p3.Id, $p4.Id, $p5.Id, $p6.Id, $p7.Id, $p9.Id
