-- clothing_shop_full.sql: cấu trúc (schema + migration) và dữ liệu demo đầy đủ.
-- Dùng khi nộp bài hoặc dựng nhanh: mở trong MySQL Workbench / phpMyAdmin rồi chạy cả file,
-- hoặc: mysql -u root -p < backend/database/clothing_shop_full.sql
-- CẢNH BÁO: file xóa và tạo lại các bảng trong clothing_shop_db.
-- Tài khoản demo (mật khẩu Demo@123): admin01@example.com, manager01@example.com, customer01@example.com
-- Tạo lại file: schema.sql -> npm run migrate -> npm run seed:demo -- --yes -> mysqldump.

CREATE DATABASE IF NOT EXISTS clothing_shop_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE clothing_shop_db;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `addresses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `addresses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `recipient_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `recipient_phone` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `province` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `district` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ward` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `street_address` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `note` text COLLATE utf8mb4_unicode_ci,
  `is_default` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `addresses_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `addresses` WRITE;
/*!40000 ALTER TABLE `addresses` DISABLE KEYS */;
INSERT INTO `addresses` VALUES (1,3,'Nguyễn Minh Anh','0900000001','TP. Hồ Chí Minh','Quận 1','Phường Bến Nghé','12 Nguyễn Huệ',NULL,1,'2026-12-10 16:18:49'),(2,3,'Nguyễn Minh Anh','0900000001','TP. Hồ Chí Minh','TP. Thủ Đức','Phường Hiệp Phú','45 Lê Văn Việt','Giao giờ hành chính',0,'2026-12-10 16:18:49'),(3,4,'Trần Gia Huy','0900000002','Hà Nội','Quận Cầu Giấy','Phường Trung Hòa','88 Trần Duy Hưng',NULL,1,'2026-12-10 16:18:49'),(4,5,'Lê Thảo Vy','0900000005','Đà Nẵng','Quận Hải Châu','Phường Hải Châu 1','21 Bạch Đằng',NULL,1,'2026-12-10 16:18:49');
/*!40000 ALTER TABLE `addresses` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `action` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_id` int DEFAULT NULL,
  `old_values` json DEFAULT NULL,
  `new_values` json DEFAULT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `audit_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `auth_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_tokens` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `kind` enum('REFRESH','RESET','REVOKED') COLLATE utf8mb4_unicode_ci NOT NULL,
  `token_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token_hash` (`token_hash`),
  KEY `idx_auth_tokens_user` (`user_id`,`kind`),
  KEY `idx_auth_tokens_exp` (`expires_at`),
  CONSTRAINT `auth_tokens_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `auth_tokens` WRITE;
/*!40000 ALTER TABLE `auth_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_tokens` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `banners`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `banners` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subtitle` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `badge_text` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `badge_color` varchar(7) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `button_text` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `link_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `text_position` enum('left','center','right') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'left',
  `text_theme` enum('light','dark') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'light',
  `image_desktop` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_mobile` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `starts_at` datetime DEFAULT NULL,
  `ends_at` datetime DEFAULT NULL,
  `display_order` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_banners_order` (`display_order`,`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `banners` WRITE;
/*!40000 ALTER TABLE `banners` DISABLE KEYS */;
INSERT INTO `banners` VALUES (1,'Define your own style.','Khám phá bộ sưu tập thời trang hiện đại. Đơn giản, tinh tế và đầy cá tính.','TV Fashion / Collection 2026','#d4ad76','KHÁM PHÁ NGAY','/products','left','light','/images/banners/hero-desktop.webp','/images/banners/hero-mobile.webp',1,NULL,NULL,0,'2026-12-10 16:18:49','2026-12-10 16:18:49'),(2,'Mùa đông ấm áp','Cập nhật áo mới đón Noel. Khám phá ngay áo nỉ, áo len và áo khoác ấm áp, ngập tràn không khí lễ hội.','Bộ sưu tập Giáng sinh','#1f6b45','XEM NGAY','/collections/ao?sort=newest','left','light','/images/banners/noel-desktop.webp','/images/banners/noel-mobile.webp',1,NULL,NULL,1,'2026-12-10 16:18:49','2026-12-10 16:18:49'),(3,'Đại tiệc giảm giá','Sale lên đến 50%. Áp dụng cho sản phẩm thu đông mới nhất.','Ưu đãi lớn','#b91c1c','SĂN SALE NGAY','/products?onSale=true','left','light','/images/banners/sale-desktop.webp','/images/banners/sale-mobile.webp',1,NULL,NULL,2,'2026-12-10 16:18:49','2026-12-10 16:18:49'),(4,'Linh hoạt chuyển nhịp','Chất liệu co giãn tối đa, thấm hút vượt trội. Sẵn sàng cùng bạn chinh phục mọi thử thách mỗi ngày.','TV Active','#1e3fae','KHÁM PHÁ NGAY','/products','left','light','/images/banners/active-desktop.webp','/images/banners/active-mobile.webp',1,NULL,NULL,3,'2026-12-10 16:18:49','2026-12-10 16:18:49'),(5,'Denim & Casual','Phóng khoáng, bụi bặm và không bao giờ lỗi mốt. BST Jeans mới nhất đã sẵn sàng trên kệ.','Casual Wear','#a67c2e','MUA NGAY','/collections/quan','left','light','/images/banners/denim-desktop.webp','/images/banners/denim-mobile.webp',1,NULL,NULL,4,'2026-12-10 16:18:49','2026-12-10 16:18:49');
/*!40000 ALTER TABLE `banners` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `brands`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `brands` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `logo_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `brands` WRITE;
/*!40000 ALTER TABLE `brands` DISABLE KEYS */;
INSERT INTO `brands` VALUES (1,'TV Studio',NULL,NULL,'ACTIVE'),(2,'TV Denim',NULL,NULL,'ACTIVE');
/*!40000 ALTER TABLE `brands` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `cart_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cart_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `cart_id` int NOT NULL,
  `product_id` int NOT NULL,
  `variant_id` int DEFAULT NULL,
  `quantity` int NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `variant_key` int GENERATED ALWAYS AS (ifnull(`variant_id`,0)) STORED,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cart_item_variant` (`cart_id`,`product_id`,`variant_key`),
  KEY `product_id` (`product_id`),
  KEY `fk_cart_items_variant` (`variant_id`),
  CONSTRAINT `cart_items_ibfk_1` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`id`),
  CONSTRAINT `cart_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `fk_cart_items_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`id`),
  CONSTRAINT `chk_cart_items_1` CHECK ((`quantity` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `cart_items` WRITE;
/*!40000 ALTER TABLE `cart_items` DISABLE KEYS */;
INSERT INTO `cart_items` (`id`, `cart_id`, `product_id`, `variant_id`, `quantity`, `created_at`) VALUES (1,1,2,5,1,'2026-12-10 16:18:49'),(2,1,10,29,1,'2026-12-10 16:18:49');
/*!40000 ALTER TABLE `cart_items` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `carts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `carts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  CONSTRAINT `carts_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `carts` WRITE;
/*!40000 ALTER TABLE `carts` DISABLE KEYS */;
INSERT INTO `carts` VALUES (1,3,'2026-12-10 16:18:49','2026-12-10 16:18:49');
/*!40000 ALTER TABLE `carts` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `parent_id` int DEFAULT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `display_order` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  KEY `parent_id` (`parent_id`),
  CONSTRAINT `categories_ibfk_1` FOREIGN KEY (`parent_id`) REFERENCES `categories` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES (1,NULL,'Áo thun & Polo','ao-thun-polo','Áo thun nam nữ, áo polo và phong cách basic',NULL,'ACTIVE',0,'2026-12-10 16:18:49'),(2,NULL,'Áo sơ mi','ao-so-mi','Sơ mi Oxford, linen, caro cho mọi dịp',NULL,'ACTIVE',1,'2026-12-10 16:18:49'),(3,NULL,'Quần jeans','quan-jeans','Denim slim, straight, wide-leg',NULL,'ACTIVE',2,'2026-12-10 16:18:49'),(4,NULL,'Quần tây, short & jogger','quan-tay-short-jogger','Quần cơ bản, thể thao và smart casual',NULL,'ACTIVE',3,'2026-12-10 16:18:49'),(5,NULL,'Hoodie & Áo khoác','hoodie-ao-khoac','Hoodie, sweater, bomber và denim jacket',NULL,'ACTIVE',4,'2026-12-10 16:18:49'),(6,NULL,'Phụ kiện','phu-kien','Nón, túi và phụ kiện thời trang',NULL,'ACTIVE',5,'2026-12-10 16:18:49');
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `comments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `comments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `review_id` int NOT NULL,
  `user_id` int NOT NULL,
  `parent_id` int DEFAULT NULL,
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('VISIBLE','HIDDEN') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'VISIBLE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `review_id` (`review_id`),
  KEY `user_id` (`user_id`),
  KEY `parent_id` (`parent_id`),
  CONSTRAINT `comments_ibfk_1` FOREIGN KEY (`review_id`) REFERENCES `reviews` (`id`),
  CONSTRAINT `comments_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `comments_ibfk_3` FOREIGN KEY (`parent_id`) REFERENCES `comments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `comments` WRITE;
/*!40000 ALTER TABLE `comments` DISABLE KEYS */;
/*!40000 ALTER TABLE `comments` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `coupon_usages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `coupon_usages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `coupon_id` int NOT NULL,
  `user_id` int NOT NULL,
  `order_id` int NOT NULL,
  `discount_amount` decimal(15,2) NOT NULL,
  `used_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_id` (`order_id`),
  KEY `coupon_id` (`coupon_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `coupon_usages_ibfk_1` FOREIGN KEY (`coupon_id`) REFERENCES `coupons` (`id`),
  CONSTRAINT `coupon_usages_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `coupon_usages_ibfk_3` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  CONSTRAINT `chk_coupon_usages_1` CHECK ((`discount_amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `coupon_usages` WRITE;
/*!40000 ALTER TABLE `coupon_usages` DISABLE KEYS */;
/*!40000 ALTER TABLE `coupon_usages` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `coupons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `coupons` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `discount_type` enum('PERCENT','FIXED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PERCENT',
  `discount_value` decimal(15,2) NOT NULL,
  `max_discount` decimal(15,2) DEFAULT NULL,
  `min_order_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `usage_limit` int DEFAULT NULL,
  `usage_per_user` int NOT NULL DEFAULT '1',
  `start_date` datetime NOT NULL,
  `end_date` datetime NOT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  CONSTRAINT `chk_coupons_1` CHECK ((`discount_value` >= 0)),
  CONSTRAINT `chk_coupons_2` CHECK ((`min_order_amount` >= 0)),
  CONSTRAINT `chk_coupons_3` CHECK (((`max_discount` is null) or (`max_discount` >= 0))),
  CONSTRAINT `chk_coupons_4` CHECK ((`end_date` >= `start_date`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `coupons` WRITE;
/*!40000 ALTER TABLE `coupons` DISABLE KEYS */;
/*!40000 ALTER TABLE `coupons` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reference_id` int DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `product_id` int NOT NULL,
  `variant_id` int DEFAULT NULL,
  `product_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `variant_label` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `unit_price` decimal(15,2) NOT NULL,
  `quantity` int NOT NULL,
  `total_price` decimal(15,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  KEY `product_id` (`product_id`),
  KEY `fk_order_items_variant` (`variant_id`),
  CONSTRAINT `fk_order_items_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`id`),
  CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `chk_order_items_1` CHECK ((`unit_price` >= 0)),
  CONSTRAINT `chk_order_items_2` CHECK ((`quantity` > 0)),
  CONSTRAINT `chk_order_items_3` CHECK ((`total_price` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES (1,1,6,17,'Áo sơ mi Linen Beige','Beige / M',420000.00,1,420000.00),(2,1,19,55,'Nón lưỡi trai TV Logo','Đen / Free Size',150000.00,1,150000.00),(3,1,8,23,'Quần jeans Straight Fit xanh','Xanh denim / 30',479000.00,1,479000.00),(4,2,20,56,'Túi tote Canvas TV','Đen / Free Size',180000.00,1,180000.00),(5,2,3,8,'Áo thun Basic Cotton','Đen / M',199000.00,1,199000.00),(6,3,13,39,'Quần jogger Street','Đen / L',420000.00,1,420000.00),(7,4,14,42,'Hoodie nỉ trơn Oversize','Trắng / L',549000.00,1,549000.00),(8,5,4,11,'Áo polo Regular Fit','Trắng / M',289000.00,2,578000.00),(9,6,16,47,'Áo khoác Bomber Street','Đen / M',690000.00,1,690000.00),(10,7,9,26,'Quần jeans Slim Fit đen','Đen / 30',569000.00,1,569000.00),(11,7,1,3,'Áo thun Oversize TV Essential','Trắng / L',199000.00,2,398000.00),(12,8,12,35,'Quần short kaki Basic','Beige / M',279000.00,1,279000.00),(13,9,17,50,'Áo khoác Denim Vintage','Xanh denim / M',850000.00,1,850000.00),(14,10,11,32,'Quần tây form suông','Đen / 30',490000.00,1,490000.00),(15,11,14,41,'Hoodie nỉ trơn Oversize','Trắng / M',549000.00,1,549000.00),(16,11,4,12,'Áo polo Regular Fit','Trắng / L',289000.00,1,289000.00);
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `order_status_histories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_status_histories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `old_status` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `new_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `changed_by` int DEFAULT NULL,
  `note` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  KEY `changed_by` (`changed_by`),
  CONSTRAINT `order_status_histories_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  CONSTRAINT `order_status_histories_ibfk_2` FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=45 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `order_status_histories` WRITE;
/*!40000 ALTER TABLE `order_status_histories` DISABLE KEYS */;
INSERT INTO `order_status_histories` VALUES (1,1,NULL,'PENDING_CONFIRMATION',3,'Customer tạo đơn','2026-11-28 14:28:49'),(2,1,'PENDING_CONFIRMATION','CONFIRMED',2,'Manager cập nhật đơn','2026-11-28 20:28:49'),(3,1,'CONFIRMED','PROCESSING',2,'Manager cập nhật đơn','2026-11-29 02:28:49'),(4,1,'PROCESSING','SHIPPING',2,'Manager cập nhật đơn','2026-11-29 08:28:49'),(5,1,'SHIPPING','DELIVERED',2,'Manager cập nhật đơn','2026-11-29 14:28:49'),(6,1,'DELIVERED','COMPLETED',2,'Manager cập nhật đơn','2026-11-29 20:28:49'),(7,2,NULL,'PENDING_CONFIRMATION',3,'Customer tạo đơn','2026-12-01 14:38:49'),(8,2,'PENDING_CONFIRMATION','CONFIRMED',2,'Manager cập nhật đơn','2026-12-01 20:38:49'),(9,2,'CONFIRMED','PROCESSING',2,'Manager cập nhật đơn','2026-12-02 02:38:49'),(10,2,'PROCESSING','SHIPPING',2,'Manager cập nhật đơn','2026-12-02 08:38:49'),(11,2,'SHIPPING','DELIVERED',2,'Manager cập nhật đơn','2026-12-02 14:38:49'),(12,2,'DELIVERED','COMPLETED',2,'Manager cập nhật đơn','2026-12-02 20:38:49'),(13,3,NULL,'PENDING_CONFIRMATION',3,'Customer tạo đơn','2026-12-05 14:48:49'),(14,3,'PENDING_CONFIRMATION','CANCELLED',3,'Muốn thay đổi sản phẩm / size','2026-12-05 20:48:49'),(15,4,NULL,'PENDING_CONFIRMATION',3,'Customer tạo đơn','2026-12-08 14:58:49'),(16,4,'PENDING_CONFIRMATION','CONFIRMED',2,'Manager cập nhật đơn','2026-12-08 20:58:49'),(17,4,'CONFIRMED','PROCESSING',2,'Manager cập nhật đơn','2026-12-09 02:58:49'),(18,4,'PROCESSING','SHIPPING',2,'Manager cập nhật đơn','2026-12-09 08:58:49'),(19,5,NULL,'PENDING_CONFIRMATION',3,'Customer tạo đơn','2026-12-10 15:08:49'),(20,6,NULL,'PENDING_PAYMENT',3,'Customer tạo đơn','2026-12-10 15:18:49'),(21,7,NULL,'PENDING_PAYMENT',4,'Customer tạo đơn','2026-11-25 15:28:49'),(22,7,'PENDING_PAYMENT','PENDING_CONFIRMATION',4,'Thanh toán mô phỏng thành công','2026-11-25 21:28:49'),(23,7,'PENDING_CONFIRMATION','CONFIRMED',2,'Manager cập nhật đơn','2026-11-26 03:28:49'),(24,7,'CONFIRMED','PROCESSING',2,'Manager cập nhật đơn','2026-11-26 09:28:49'),(25,7,'PROCESSING','SHIPPING',2,'Manager cập nhật đơn','2026-11-26 15:28:49'),(26,7,'SHIPPING','DELIVERED',2,'Manager cập nhật đơn','2026-11-26 21:28:49'),(27,7,'DELIVERED','COMPLETED',2,'Manager cập nhật đơn','2026-11-27 03:28:49'),(28,8,NULL,'PENDING_CONFIRMATION',4,'Customer tạo đơn','2026-12-07 15:38:49'),(29,8,'PENDING_CONFIRMATION','CONFIRMED',2,'Manager cập nhật đơn','2026-12-07 21:38:49'),(30,8,'CONFIRMED','PROCESSING',2,'Manager cập nhật đơn','2026-12-08 03:38:49'),(31,8,'PROCESSING','SHIPPING',2,'Manager cập nhật đơn','2026-12-08 09:38:49'),(32,8,'SHIPPING','DELIVERED',2,'Manager cập nhật đơn','2026-12-08 15:38:49'),(33,9,NULL,'PENDING_PAYMENT',4,'Customer tạo đơn','2026-12-09 15:48:49'),(34,9,'PENDING_PAYMENT','PENDING_CONFIRMATION',4,'Thanh toán mô phỏng thành công','2026-12-09 21:48:49'),(35,9,'PENDING_CONFIRMATION','CONFIRMED',2,'Manager cập nhật đơn','2026-12-10 03:48:49'),(36,9,'CONFIRMED','PROCESSING',2,'Manager cập nhật đơn','2026-12-10 09:48:49'),(37,10,NULL,'PENDING_CONFIRMATION',4,'Customer tạo đơn','2026-12-09 15:58:49'),(38,10,'PENDING_CONFIRMATION','CONFIRMED',2,'Manager cập nhật đơn','2026-12-09 21:58:49'),(39,11,NULL,'PENDING_CONFIRMATION',5,'Customer tạo đơn','2026-11-20 16:08:49'),(40,11,'PENDING_CONFIRMATION','CONFIRMED',2,'Manager cập nhật đơn','2026-11-20 22:08:49'),(41,11,'CONFIRMED','PROCESSING',2,'Manager cập nhật đơn','2026-11-21 04:08:49'),(42,11,'PROCESSING','SHIPPING',2,'Manager cập nhật đơn','2026-11-21 10:08:49'),(43,11,'SHIPPING','DELIVERED',2,'Manager cập nhật đơn','2026-11-21 16:08:49'),(44,11,'DELIVERED','COMPLETED',2,'Manager cập nhật đơn','2026-11-21 22:08:49');
/*!40000 ALTER TABLE `order_status_histories` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` int NOT NULL,
  `recipient_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `recipient_phone` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `shipping_address` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `shipping_method_id` int DEFAULT NULL,
  `coupon_id` int DEFAULT NULL,
  `subtotal` decimal(15,2) NOT NULL,
  `shipping_fee` decimal(15,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(15,2) NOT NULL,
  `payment_method_id` int NOT NULL,
  `payment_status` enum('UNPAID','PAID','FAILED','REFUNDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UNPAID',
  `order_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `note` text COLLATE utf8mb4_unicode_ci,
  `internal_note` text COLLATE utf8mb4_unicode_ci,
  `cancel_reason` text COLLATE utf8mb4_unicode_ci,
  `cancel_request_status` enum('PENDING','APPROVED','REJECTED') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cancel_request_reason` text COLLATE utf8mb4_unicode_ci,
  `cancel_requested_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_code` (`order_code`),
  KEY `user_id` (`user_id`),
  KEY `shipping_method_id` (`shipping_method_id`),
  KEY `coupon_id` (`coupon_id`),
  KEY `payment_method_id` (`payment_method_id`),
  CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `orders_ibfk_2` FOREIGN KEY (`shipping_method_id`) REFERENCES `shipping_methods` (`id`),
  CONSTRAINT `orders_ibfk_3` FOREIGN KEY (`coupon_id`) REFERENCES `coupons` (`id`),
  CONSTRAINT `orders_ibfk_4` FOREIGN KEY (`payment_method_id`) REFERENCES `payment_methods` (`id`),
  CONSTRAINT `chk_orders_1` CHECK ((`subtotal` >= 0)),
  CONSTRAINT `chk_orders_2` CHECK ((`shipping_fee` >= 0)),
  CONSTRAINT `chk_orders_3` CHECK ((`discount_amount` >= 0)),
  CONSTRAINT `chk_orders_4` CHECK ((`total_amount` >= 0)),
  CONSTRAINT `chk_orders_5` CHECK ((`order_status` in (_latin1'PENDING_PAYMENT',_latin1'PENDING_CONFIRMATION',_latin1'CONFIRMED',_latin1'PROCESSING',_latin1'SHIPPING',_latin1'DELIVERED',_latin1'COMPLETED',_latin1'CANCELLED',_latin1'DELIVERY_FAILED',_latin1'REFUND_REQUESTED',_latin1'REFUNDED')))
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES (1,'ORD-DEMO-0001',3,'Nguyễn Minh Anh','0900000001','12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',1,NULL,1049000.00,0.00,0.00,1049000.00,1,'PAID','COMPLETED',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-28 14:28:49','2026-11-29 20:28:49'),(2,'ORD-DEMO-0002',3,'Nguyễn Minh Anh','0900000001','12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',1,NULL,379000.00,30000.00,0.00,409000.00,1,'PAID','COMPLETED','Gọi trước khi giao',NULL,NULL,NULL,NULL,NULL,'2026-12-01 14:38:49','2026-12-02 20:38:49'),(3,'ORD-DEMO-0003',3,'Nguyễn Minh Anh','0900000001','12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',1,NULL,420000.00,30000.00,0.00,450000.00,1,'UNPAID','CANCELLED',NULL,NULL,'Muốn thay đổi sản phẩm / size',NULL,NULL,NULL,'2026-12-05 14:48:49','2026-12-05 20:48:49'),(4,'ORD-DEMO-0004',3,'Nguyễn Minh Anh','0900000001','45 Lê Văn Việt, Phường Hiệp Phú, TP. Thủ Đức, TP. Hồ Chí Minh',1,NULL,549000.00,0.00,0.00,549000.00,1,'UNPAID','SHIPPING',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-08 14:58:49','2026-12-09 08:58:49'),(5,'ORD-DEMO-0005',3,'Nguyễn Minh Anh','0900000001','12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',1,NULL,578000.00,0.00,0.00,578000.00,1,'UNPAID','PENDING_CONFIRMATION',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-10 15:08:49','2026-12-10 15:08:49'),(6,'ORD-DEMO-0006',3,'Nguyễn Minh Anh','0900000001','12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',1,NULL,690000.00,0.00,0.00,690000.00,2,'UNPAID','PENDING_PAYMENT',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-10 15:18:49','2026-12-10 15:18:49'),(7,'ORD-DEMO-0007',4,'Trần Gia Huy','0900000002','88 Trần Duy Hưng, Phường Trung Hòa, Quận Cầu Giấy, Hà Nội',1,NULL,967000.00,0.00,0.00,967000.00,2,'PAID','COMPLETED',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-25 15:28:49','2026-11-27 03:28:49'),(8,'ORD-DEMO-0008',4,'Trần Gia Huy','0900000002','88 Trần Duy Hưng, Phường Trung Hòa, Quận Cầu Giấy, Hà Nội',1,NULL,279000.00,30000.00,0.00,309000.00,1,'PAID','DELIVERED',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-07 15:38:49','2026-12-08 15:38:49'),(9,'ORD-DEMO-0009',4,'Trần Gia Huy','0900000002','88 Trần Duy Hưng, Phường Trung Hòa, Quận Cầu Giấy, Hà Nội',1,NULL,850000.00,0.00,0.00,850000.00,2,'PAID','PROCESSING',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-09 15:48:49','2026-12-10 09:48:49'),(10,'ORD-DEMO-0010',4,'Trần Gia Huy','0900000002','88 Trần Duy Hưng, Phường Trung Hòa, Quận Cầu Giấy, Hà Nội',1,NULL,490000.00,30000.00,0.00,520000.00,1,'UNPAID','CONFIRMED',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-09 15:58:49','2026-12-09 21:58:49'),(11,'ORD-DEMO-0011',5,'Lê Thảo Vy','0900000005','21 Bạch Đằng, Phường Hải Châu 1, Quận Hải Châu, Đà Nẵng',1,NULL,838000.00,0.00,0.00,838000.00,1,'PAID','COMPLETED',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-20 16:08:49','2026-11-21 22:08:49');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `payment_methods`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_methods` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `payment_methods` WRITE;
/*!40000 ALTER TABLE `payment_methods` DISABLE KEYS */;
INSERT INTO `payment_methods` VALUES (1,'COD','Thanh toán khi nhận hàng',NULL,'ACTIVE'),(2,'SIMULATED','Thanh toán online (mô phỏng)',NULL,'ACTIVE');
/*!40000 ALTER TABLE `payment_methods` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `payment_method_id` int NOT NULL,
  `transaction_code` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `amount` decimal(15,2) NOT NULL,
  `status` enum('PENDING','SUCCESS','FAILED','CANCELLED','REFUNDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `gateway_response` json DEFAULT NULL,
  `paid_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `transaction_code` (`transaction_code`),
  KEY `order_id` (`order_id`),
  KEY `payment_method_id` (`payment_method_id`),
  CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  CONSTRAINT `payments_ibfk_2` FOREIGN KEY (`payment_method_id`) REFERENCES `payment_methods` (`id`),
  CONSTRAINT `chk_payments_1` CHECK ((`amount` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` VALUES (1,1,1,'COD-1',1049000.00,'SUCCESS',NULL,'2026-11-29 14:28:49','2026-11-29 14:28:49'),(2,2,1,'COD-2',409000.00,'SUCCESS',NULL,'2026-12-02 14:38:49','2026-12-02 14:38:49'),(3,7,2,'SIM-DEMO-7',967000.00,'SUCCESS',NULL,'2026-11-25 21:28:49','2026-11-25 21:28:49'),(4,8,1,'COD-8',309000.00,'SUCCESS',NULL,'2026-12-08 15:38:49','2026-12-08 15:38:49'),(5,9,2,'SIM-DEMO-9',850000.00,'SUCCESS',NULL,'2026-12-09 21:48:49','2026-12-09 21:48:49'),(6,11,1,'COD-11',838000.00,'SUCCESS',NULL,'2026-11-21 16:08:49','2026-11-21 16:08:49');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `product_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_images` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_primary` tinyint(1) NOT NULL DEFAULT '0',
  `display_order` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `product_images_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `product_images` WRITE;
/*!40000 ALTER TABLE `product_images` DISABLE KEYS */;
INSERT INTO `product_images` VALUES (1,1,'/images/products/tee-001.webp',1,0),(2,1,'/images/products/tee-001-detail.webp',0,1),(3,2,'/images/products/tee-002.webp',1,0),(4,2,'/images/products/tee-002-detail.webp',0,1),(5,3,'/images/products/tee-003.webp',1,0),(6,3,'/images/products/tee-003-detail.webp',0,1),(7,4,'/images/products/polo-004.webp',1,0),(8,4,'/images/products/polo-004-detail.webp',0,1),(9,5,'/images/products/shirt-005.webp',1,0),(10,5,'/images/products/shirt-005-detail.webp',0,1),(11,6,'/images/products/shirt-006.webp',1,0),(12,6,'/images/products/shirt-006-detail.webp',0,1),(13,7,'/images/products/shirt-007.webp',1,0),(14,7,'/images/products/shirt-007-detail.webp',0,1),(15,8,'/images/products/jean-008.webp',1,0),(16,8,'/images/products/jean-008-detail.webp',0,1),(17,9,'/images/products/jean-009.webp',1,0),(18,9,'/images/products/jean-009-detail.webp',0,1),(19,10,'/images/products/jean-010.webp',1,0),(20,10,'/images/products/jean-010-detail.webp',0,1),(21,11,'/images/products/pant-011.webp',1,0),(22,11,'/images/products/pant-011-detail.webp',0,1),(23,12,'/images/products/short-012.webp',1,0),(24,12,'/images/products/short-012-detail.webp',0,1),(25,13,'/images/products/jog-013.webp',1,0),(26,13,'/images/products/jog-013-detail.webp',0,1),(27,14,'/images/products/hood-014.webp',1,0),(28,14,'/images/products/hood-014-detail.webp',0,1),(29,15,'/images/products/hood-015.webp',1,0),(30,15,'/images/products/hood-015-detail.webp',0,1),(31,16,'/images/products/jack-016.webp',1,0),(32,16,'/images/products/jack-016-detail.webp',0,1),(33,17,'/images/products/jack-017.webp',1,0),(34,17,'/images/products/jack-017-detail.webp',0,1),(35,18,'/images/products/sweat-018.webp',1,0),(36,18,'/images/products/sweat-018-detail.webp',0,1),(37,19,'/images/products/cap-019.webp',1,0),(38,19,'/images/products/cap-019-detail.webp',0,1),(39,20,'/images/products/tote-020.webp',1,0),(40,20,'/images/products/tote-020-detail.webp',0,1);
/*!40000 ALTER TABLE `product_images` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `product_variants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_variants` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `sku` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `color` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `size` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `price_adjustment` decimal(15,2) NOT NULL DEFAULT '0.00',
  `stock_quantity` int NOT NULL DEFAULT '0',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_variant` (`product_id`,`color`,`size`),
  UNIQUE KEY `sku` (`sku`),
  CONSTRAINT `product_variants_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `chk_variants_1` CHECK ((`price_adjustment` >= 0)),
  CONSTRAINT `chk_variants_2` CHECK ((`stock_quantity` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=57 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `product_variants` WRITE;
/*!40000 ALTER TABLE `product_variants` DISABLE KEYS */;
INSERT INTO `product_variants` VALUES (1,1,'TEE-001-TRANG-S','Trắng','S',0.00,15,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(2,1,'TEE-001-TRANG-M','Trắng','M',0.00,15,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(3,1,'TEE-001-TRANG-L','Trắng','L',0.00,15,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(4,2,'TEE-002-TRANG-S','Trắng','S',0.00,16,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(5,2,'TEE-002-TRANG-M','Trắng','M',0.00,16,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(6,2,'TEE-002-TRANG-L','Trắng','L',0.00,16,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(7,3,'TEE-003-DEN-S','Đen','S',0.00,14,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(8,3,'TEE-003-DEN-M','Đen','M',0.00,14,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(9,3,'TEE-003-DEN-L','Đen','L',0.00,14,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(10,4,'POLO-004-TRANG-S','Trắng','S',0.00,15,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(11,4,'POLO-004-TRANG-M','Trắng','M',0.00,15,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(12,4,'POLO-004-TRANG-L','Trắng','L',0.00,15,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(13,5,'SHIRT-005-BEIGE-S','Beige','S',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(14,5,'SHIRT-005-BEIGE-M','Beige','M',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(15,5,'SHIRT-005-BEIGE-L','Beige','L',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(16,6,'SHIRT-006-BEIGE-S','Beige','S',0.00,12,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(17,6,'SHIRT-006-BEIGE-M','Beige','M',0.00,9,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(18,6,'SHIRT-006-BEIGE-L','Beige','L',0.00,12,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(19,7,'SHIRT-007-DEN-S','Đen','S',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(20,7,'SHIRT-007-DEN-M','Đen','M',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(21,7,'SHIRT-007-DEN-L','Đen','L',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(22,8,'JEAN-008-XANH-DENIM-28','Xanh denim','28',0.00,9,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(23,8,'JEAN-008-XANH-DENIM-30','Xanh denim','30',0.00,9,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(24,8,'JEAN-008-XANH-DENIM-32','Xanh denim','32',0.00,9,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(25,9,'JEAN-009-DEN-28','Đen','28',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(26,9,'JEAN-009-DEN-30','Đen','30',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(27,9,'JEAN-009-DEN-32','Đen','32',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(28,10,'JEAN-010-XANH-DENIM-28','Xanh denim','28',0.00,9,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(29,10,'JEAN-010-XANH-DENIM-30','Xanh denim','30',0.00,9,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(30,10,'JEAN-010-XANH-DENIM-32','Xanh denim','32',0.00,9,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(31,11,'PANT-011-DEN-28','Đen','28',0.00,9,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(32,11,'PANT-011-DEN-30','Đen','30',0.00,9,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(33,11,'PANT-011-DEN-32','Đen','32',0.00,9,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(34,12,'SHORT-012-BEIGE-S','Beige','S',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(35,12,'SHORT-012-BEIGE-M','Beige','M',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(36,12,'SHORT-012-BEIGE-L','Beige','L',0.00,10,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(37,13,'JOG-013-DEN-S','Đen','S',0.00,13,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(38,13,'JOG-013-DEN-M','Đen','M',0.00,13,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(39,13,'JOG-013-DEN-L','Đen','L',0.00,13,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(40,14,'HOOD-014-TRANG-S','Trắng','S',0.00,12,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(41,14,'HOOD-014-TRANG-M','Trắng','M',0.00,12,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(42,14,'HOOD-014-TRANG-L','Trắng','L',0.00,12,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(43,15,'HOOD-015-DEN-S','Đen','S',0.00,12,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(44,15,'HOOD-015-DEN-M','Đen','M',0.00,12,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(45,15,'HOOD-015-DEN-L','Đen','L',0.00,11,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(46,16,'JACK-016-DEN-S','Đen','S',0.00,8,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(47,16,'JACK-016-DEN-M','Đen','M',0.00,8,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(48,16,'JACK-016-DEN-L','Đen','L',0.00,8,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(49,17,'JACK-017-XANH-DENIM-S','Xanh denim','S',0.00,6,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(50,17,'JACK-017-XANH-DENIM-M','Xanh denim','M',0.00,6,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(51,17,'JACK-017-XANH-DENIM-L','Xanh denim','L',0.00,6,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(52,18,'SWEAT-018-DEN-S','Đen','S',0.00,0,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(53,18,'SWEAT-018-DEN-M','Đen','M',0.00,0,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(54,18,'SWEAT-018-DEN-L','Đen','L',0.00,0,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(55,19,'CAP-019-DEN-FREE-SIZE','Đen','Free Size',0.00,21,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(56,20,'TOTE-020-DEN-FREE-SIZE','Đen','Free Size',0.00,27,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49');
/*!40000 ALTER TABLE `product_variants` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `category_id` int NOT NULL,
  `brand_id` int DEFAULT NULL,
  `sku` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `short_description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `original_price` decimal(15,2) NOT NULL,
  `sale_price` decimal(15,2) NOT NULL,
  `stock_quantity` int NOT NULL DEFAULT '0',
  `thumbnail` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE','DISCONTINUED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sku` (`sku`),
  UNIQUE KEY `slug` (`slug`),
  KEY `category_id` (`category_id`),
  KEY `brand_id` (`brand_id`),
  CONSTRAINT `products_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`),
  CONSTRAINT `products_ibfk_2` FOREIGN KEY (`brand_id`) REFERENCES `brands` (`id`),
  CONSTRAINT `chk_products_1` CHECK ((`original_price` >= 0)),
  CONSTRAINT `chk_products_2` CHECK ((`sale_price` >= 0)),
  CONSTRAINT `chk_products_3` CHECK ((`stock_quantity` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,1,1,'TEE-001','Áo thun Oversize TV Essential','ao-thun-oversize-tv-essential','Áo thun cotton form rộng, phong cách tối giản.','Chất liệu cotton mềm mại, form oversize thoải mái. Dễ phối cùng quần jeans, quần short hoặc jogger.',245000.00,199000.00,45,'/images/products/tee-001.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(2,1,1,'TEE-002','Áo thun Graphic Street','ao-thun-graphic-street','Áo thun in hình phong cách đường phố.','Áo thun graphic unisex với họa tiết hiện đại, đường may chắc chắn, phù hợp phong cách urban street.',299000.00,249000.00,48,'/images/products/tee-002.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(3,1,1,'TEE-003','Áo thun Basic Cotton','ao-thun-basic-cotton','Áo thun trơn mặc hằng ngày.','Thiết kế tối giản, chất vải cotton thoáng mát, phù hợp đi học, đi làm và dạo phố.',199000.00,199000.00,42,'/images/products/tee-003.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(4,1,1,'POLO-004','Áo polo Regular Fit','ao-polo-regular-fit','Áo polo cổ bẻ lịch sự, trẻ trung.','Kiểu dáng regular fit, phù hợp nhiều hoàn cảnh từ đi chơi đến môi trường công sở.',329000.00,289000.00,45,'/images/products/polo-004.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(5,2,1,'SHIRT-005','Áo sơ mi Oxford trắng','ao-so-mi-oxford-trang','Sơ mi Oxford trắng thanh lịch.','Vải Oxford chắc chắn, bề mặt mềm và dễ phối với quần tây hoặc jeans.',450000.00,399000.00,30,'/images/products/shirt-005.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(6,2,1,'SHIRT-006','Áo sơ mi Linen Beige','ao-so-mi-linen-beige','Sơ mi linen màu beige nhẹ nhàng.','Chất liệu linen thoáng mát, phong cách casual, thích hợp thời tiết nóng.',420000.00,420000.00,33,'/images/products/shirt-006.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(7,2,1,'SHIRT-007','Áo sơ mi caro Casual','ao-so-mi-caro-casual','Sơ mi caro phong cách năng động.','Form thoải mái, họa tiết caro dễ phối nhiều trang phục.',375000.00,329000.00,30,'/images/products/shirt-007.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(8,3,2,'JEAN-008','Quần jeans Straight Fit xanh','quan-jeans-straight-fit-xanh','Jeans xanh dáng suông cổ điển.','Denim bền chắc, dáng straight fit không bó sát, dễ phối áo thun hoặc sơ mi.',549000.00,479000.00,27,'/images/products/jean-008.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(9,3,2,'JEAN-009','Quần jeans Slim Fit đen','quan-jeans-slim-fit-den','Jeans đen slim fit hiện đại.','Denim co giãn nhẹ, phom gọn gàng, phù hợp trang phục hằng ngày.',569000.00,569000.00,30,'/images/products/jean-009.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(10,3,2,'JEAN-010','Quần jeans ống rộng Wash','quan-jeans-ong-rong-wash','Quần jeans ống rộng wash nhẹ.','Thiết kế wide-leg kết hợp hiệu ứng wash, tạo phong cách streetwear nổi bật.',599000.00,529000.00,27,'/images/products/jean-010.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(11,4,1,'PANT-011','Quần tây form suông','quan-tay-form-suong','Quần tây form suông thanh lịch.','Chất vải đứng dáng, thiết kế linh hoạt cho phong cách smart casual.',490000.00,490000.00,27,'/images/products/pant-011.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(12,4,1,'SHORT-012','Quần short kaki Basic','quan-short-kaki-basic','Quần short kaki trẻ trung.','Quần short thoáng mát, có túi tiện dụng, phù hợp dạo phố và du lịch.',320000.00,279000.00,30,'/images/products/short-012.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(13,4,1,'JOG-013','Quần jogger Street','quan-jogger-street','Jogger năng động, thoải mái.','Cạp chun linh hoạt, phù hợp phong cách thể thao hoặc streetwear.',420000.00,420000.00,39,'/images/products/jog-013.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(14,5,1,'HOOD-014','Hoodie nỉ trơn Oversize','hoodie-ni-tron-oversize','Hoodie nỉ phong cách tối giản.','Nỉ mềm ấm, mũ rộng, thiết kế oversize dễ phối quần jeans hoặc jogger.',590000.00,549000.00,36,'/images/products/hood-014.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(15,5,1,'HOOD-015','Hoodie Zip Basic','hoodie-zip-basic','Hoodie có khóa kéo tiện dụng.','Thiết kế zip hoodie linh hoạt cho thời tiết se lạnh và phong cách layering.',620000.00,620000.00,35,'/images/products/hood-015.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(16,5,1,'JACK-016','Áo khoác Bomber Street','ao-khoac-bomber-street','Bomber thời trang đường phố.','Dáng bomber cá tính, bo tay và bo lai tạo form gọn gàng.',790000.00,690000.00,24,'/images/products/jack-016.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(17,5,2,'JACK-017','Áo khoác Denim Vintage','ao-khoac-denim-vintage','Khoác denim phong cách vintage.','Vải denim dày vừa, đường may chắc, phù hợp nhiều mùa trong năm.',850000.00,850000.00,18,'/images/products/jack-017.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(18,5,1,'SWEAT-018','Áo sweater Oversized','ao-sweater-oversized','Sweater oversize đang tạm hết hàng.','Thiết kế cổ tròn, form rộng, là ví dụ sản phẩm hết hàng để kiểm thử giao diện.',510000.00,459000.00,0,'/images/products/sweat-018.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(19,6,1,'CAP-019','Nón lưỡi trai TV Logo','non-luoi-trai-tv-logo','Nón lưỡi trai thêu logo TV.','Nón canvas với khóa điều chỉnh kích cỡ, phù hợp nhiều phong cách.',190000.00,150000.00,21,'/images/products/cap-019.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(20,6,1,'TOTE-020','Túi tote Canvas TV','tui-tote-canvas-tv','Túi canvas đơn giản, tiện dụng.','Túi tote vải canvas phù hợp đi học, đi làm và mang phụ kiện cá nhân.',180000.00,180000.00,27,'/images/products/tote-020.webp','ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `review_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `review_images` (
  `id` int NOT NULL AUTO_INCREMENT,
  `review_id` int NOT NULL,
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `review_id` (`review_id`),
  CONSTRAINT `review_images_ibfk_1` FOREIGN KEY (`review_id`) REFERENCES `reviews` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `review_images` WRITE;
/*!40000 ALTER TABLE `review_images` DISABLE KEYS */;
/*!40000 ALTER TABLE `review_images` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reviews` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `product_id` int NOT NULL,
  `order_item_id` int NOT NULL,
  `rating` tinyint NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `content` text COLLATE utf8mb4_unicode_ci,
  `status` enum('VISIBLE','HIDDEN') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'VISIBLE',
  `moderation_reason` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_item_id` (`order_item_id`),
  KEY `user_id` (`user_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `reviews_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `reviews_ibfk_3` FOREIGN KEY (`order_item_id`) REFERENCES `order_items` (`id`),
  CONSTRAINT `chk_reviews_1` CHECK ((`rating` between 1 and 5))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `reviews` WRITE;
/*!40000 ALTER TABLE `reviews` DISABLE KEYS */;
INSERT INTO `reviews` VALUES (1,3,6,1,5,NULL,'Vải linen mát, mặc đi làm rất thoải mái. Form chuẩn size.','VISIBLE',NULL,'2026-11-30 20:28:49','2026-11-30 20:28:49'),(2,3,19,2,5,NULL,'Nón đẹp, logo thêu chắc chắn, đội vừa đầu.','VISIBLE',NULL,'2026-11-30 20:28:49','2026-11-30 20:28:49'),(3,3,8,3,4,NULL,'Jeans lên form đẹp, màu xanh đúng hình. Hơi dài một chút.','VISIBLE',NULL,'2026-11-30 20:28:49','2026-11-30 20:28:49'),(4,3,3,5,3,NULL,'Áo ổn. Inbox mình để mua giá sỉ rẻ hơn nhé!!!','HIDDEN','Nội dung quảng cáo','2026-12-03 20:38:49','2026-12-03 20:38:49'),(5,4,9,10,5,'Rất đáng tiền','Màu đen không phai sau vài lần giặt, co giãn tốt.','VISIBLE',NULL,'2026-11-28 03:28:49','2026-11-28 03:28:49'),(6,4,1,11,5,NULL,'Cotton dày dặn, form oversize mặc rất có dáng.','VISIBLE',NULL,'2026-11-28 03:28:49','2026-11-28 03:28:49'),(7,5,14,15,4,NULL,'Nỉ ấm, mũ rộng. Giao hàng nhanh.','VISIBLE',NULL,'2026-11-22 22:08:49','2026-11-22 22:08:49');
/*!40000 ALTER TABLE `reviews` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'CUSTOMER','Khách hàng','2026-12-10 16:18:48'),(2,'MANAGER','Nhân viên quản lý','2026-12-10 16:18:48'),(3,'ADMIN','Quản trị viên','2026-12-10 16:18:48');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `shipping_methods`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shipping_methods` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `base_fee` decimal(15,2) NOT NULL,
  `estimated_days` int DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  PRIMARY KEY (`id`),
  CONSTRAINT `chk_shipping_methods_1` CHECK ((`base_fee` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `shipping_methods` WRITE;
/*!40000 ALTER TABLE `shipping_methods` DISABLE KEYS */;
INSERT INTO `shipping_methods` VALUES (1,'Giao hàng tiêu chuẩn','Miễn phí cho đơn từ 500.000đ, dưới mức đó 30.000đ',30000.00,3,'ACTIVE');
/*!40000 ALTER TABLE `shipping_methods` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `system_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `system_settings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `setting_key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `setting_value` text COLLATE utf8mb4_unicode_ci,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `setting_key` (`setting_key`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `system_settings` WRITE;
/*!40000 ALTER TABLE `system_settings` DISABLE KEYS */;
INSERT INTO `system_settings` VALUES (1,'contact_email','support@example.com',NULL,'2026-12-10 16:18:49'),(2,'contact_phone','',NULL,'2026-12-10 16:18:49'),(3,'return_policy','Liên hệ shop để kiểm tra điều kiện đổi trả',NULL,'2026-12-10 16:18:49'),(4,'shipping_note','Miễn phí vận chuyển cho đơn từ 500.000đ; dưới mức đó tính 30.000đ',NULL,'2026-12-10 16:18:49'),(5,'shop_address','TP. Hồ Chí Minh',NULL,'2026-12-10 16:18:49'),(6,'shop_name','TV Studio',NULL,'2026-12-10 16:18:49');
/*!40000 ALTER TABLE `system_settings` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `role_id` int NOT NULL,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `avatar` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','LOCKED','DISABLED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `phone` (`phone`),
  KEY `role_id` (`role_id`),
  CONSTRAINT `users_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,3,'Quản trị viên mẫu','admin01@example.com','0900000004','$2b$12$pvPak3m/.kdJYgDHuYFZeOIR.PkFm9UKXlotVKcYQZ42H1X496idK',NULL,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(2,2,'Quản lý mẫu','manager01@example.com','0900000003','$2b$12$pvPak3m/.kdJYgDHuYFZeOIR.PkFm9UKXlotVKcYQZ42H1X496idK',NULL,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(3,1,'Nguyễn Minh Anh','customer01@example.com','0900000001','$2b$12$pvPak3m/.kdJYgDHuYFZeOIR.PkFm9UKXlotVKcYQZ42H1X496idK',NULL,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(4,1,'Trần Gia Huy','customer02@example.com','0900000002','$2b$12$pvPak3m/.kdJYgDHuYFZeOIR.PkFm9UKXlotVKcYQZ42H1X496idK',NULL,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49'),(5,1,'Lê Thảo Vy','customer03@example.com','0900000005','$2b$12$pvPak3m/.kdJYgDHuYFZeOIR.PkFm9UKXlotVKcYQZ42H1X496idK',NULL,'ACTIVE','2026-12-10 16:18:49','2026-12-10 16:18:49');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

